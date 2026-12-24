import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** DOSE-RESPONSE AND THE SHARE OF CASES, IN CONFIGURE… AND ON THE FIGURE (fepi-2, 0.236). Four ordered levels of
 *  servings, the kernel's own reference rows: scored in the dialog, the run draws each level's odds and the chi-square
 *  for trend, 26.6. With no design connected the share of cases exposed is drawn and the fractions say why they are
 *  not. And a screen of several exposures keeps Stratify by. */
test.use({serviceWorkers:'block'});
const LEVELS=[['0',10,90],['1',20,80],['2',30,70],['3',40,60]];
const rows=LEVELS.flatMap(([s,ill,well])=>[{key:{servings:s,o:'ill'},value:ill},{key:{servings:s,o:'well'},value:well}]);
const keys=['servings','o'];
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Servings',nodes:[
  {id:'counts',type:'table_input',x:20,y:100,params:{label:'Illness by servings',keys,valueField:'n',unit:'people',
    data:{kind:'data-table',keys,valueField:'n',unit:'people',primaryKey:keys,rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'tbt',type:'two_by_two',x:320,y:100,params:{label:'Servings and illness',exposureColumn:'servings',exposed:'3',unexposed:'0',
    outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95}},
  {id:'out',type:'table_output',x:620,y:100,params:{label:'Servings and illness'}}],
  edges:[{id:'e1',from:'counts',to:'tbt',port:'records'},{id:'e2',from:'tbt',to:'out',port:'table'}]};

test('scored in Configure…, the run draws each level and the chi-square for trend, and the share of cases exposed',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'servings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('.react-flow__node[data-id="tbt"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#two-by-two-config');
  const trend=dialog.locator('fieldset.twobytwo-trend');
  await expect(trend).toBeVisible();
  for(const [value] of LEVELS)await trend.locator(`[data-twobytwo-score="${value}"]`).fill(value);
  await dialog.getByRole('button',{name:'Apply'}).click();
  await expect(page.locator('#inspector')).toContainText('a trend over 4 scored levels');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const levels=page.locator('table[data-trend]');
  await expect(levels.locator('tbody th')).toHaveText(['0','1','2','3']);
  await expect(levels.locator('tbody tr').nth(3).locator('td').last()).toHaveText('6');
  await expect(page.locator('[data-trend-test]')).toContainText('Chi-square for linear trend (extended Mantel-Haenszel): 26.6');
  const impact=page.locator('table[data-impact]');
  await expect(impact.locator('tbody th')).toHaveText(['cases exposed']);
  await expect(impact.locator('tbody td').first()).toHaveText('80.0%');
  await expect(page.locator('[data-impact-unavailable]')).toContainText('No study design is connected');
  expect(errors).toEqual([]);
});

test('a screen of several exposures keeps Stratify by in Configure…',async({page})=>{
  const errors=collectPageErrors(page);
  const list=[];let id=0;const add=(n,f1,f2,s,o)=>{for(let k=0;k<n;k++)list.push({key:{id:String(id++),f1,f2,s,o},value:1});};
  add(6,'Y','Y','A','ill');add(4,'N','N','A','well');add(5,'Y','N','B','ill');add(5,'N','Y','B','well');
  const lk=['id','f1','f2','s','o'];
  const screen={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Screen',nodes:[
    {id:'cases',type:'table_input',x:20,y:100,params:{label:'Attendees',keys:lk,valueField:'n',
      data:{kind:'data-table',keys:lk,valueField:'n',rowCount:list.length,missingValueCount:0,rows:list}}},
    {id:'tbt',type:'two_by_two',x:320,y:100,params:{label:'Foods',exposureColumn:'f1',exposureColumns:['f1','f2'],exposed:'Y',unexposed:'N',
      outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,rowsAreSubjects:true}},
    {id:'out',type:'table_output',x:620,y:100,params:{label:'Foods'}}],
    edges:[{id:'e1',from:'cases',to:'tbt',port:'records'},{id:'e2',from:'tbt',to:'out',port:'table'}]};
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'screen.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(screen))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('.react-flow__node[data-id="tbt"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#two-by-two-config');
  await expect(dialog.locator('fieldset.twobytwo-trend')).toHaveCount(0);
  await dialog.locator('#twobytwo-stratum').selectOption('s');
  await dialog.getByRole('button',{name:'Apply'}).click();
  await expect(page.locator('#inspector')).toContainText('stratified by s');
  expect(errors).toEqual([]);
});
