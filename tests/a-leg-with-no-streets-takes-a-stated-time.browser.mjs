import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A LEG WITH NO STREETS TAKES A STATED TIME, chosen in Configure… (0.229 item 1). A crossing by boat has no street
 *  network to time it, so Measure distance in a straight line takes a time as stated, with its range and where it comes
 *  from; the sentence says it, the run's table carries the minutes, and the Inspector's Result names the columns. */
const point=(id,name,x,y)=>({type:'Feature',id,properties:{name},geometry:{type:'Point',coordinates:[x,y]}});
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'A crossing',nodes:[
  {id:'from',type:'point_input',x:20,y:20,params:{label:'Port',data:{type:'FeatureCollection',features:[point('k','Kasenyi',30.43,1.40)]}}},
  {id:'to',type:'point_input',x:20,y:200,params:{label:'Landing',data:{type:'FeatureCollection',features:[point('n','Ntoroko',30.53,1.05)]}}},
  {id:'go',type:'measure_distance',x:360,y:100,params:{label:'Across the lake',unit:'kilometres'}},
  {id:'out',type:'table_output',x:660,y:100,params:{label:'Crossing'}}],
  edges:[{id:'e0',from:'from',to:'go',port:'points'},{id:'e1',from:'to',to:'go',port:'candidates'},{id:'e2',from:'go',to:'out',port:'table'}]};

test('Measure distance in a straight line takes a stated time, its range and its source',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="go"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#distance-config'),preview=dialog.locator('[data-config-section="preview"]');
  await dialog.getByLabel('Time for each line').selectOption('time');
  await dialog.getByLabel('Central, minutes').fill('180');await dialog.getByLabel('Central, minutes').blur();
  await dialog.getByLabel('Low, minutes (optional)').fill('150');await dialog.getByLabel('Low, minutes (optional)').blur();
  await dialog.getByLabel('High, minutes (optional)').fill('300');await dialog.getByLabel('High, minutes (optional)').blur();
  await dialog.getByLabel('Where the figure comes from').fill('The Cooperator, 2022');await dialog.getByLabel('Where the figure comes from').blur();
  await expect(preview).toContainText('and 180 minutes (150 to 300) for each line, from The Cooperator, 2022.');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='go').params);
  expect(params.statedTime).toEqual({by:'time',central:180,low:150,high:300,source:'The Cooperator, 2022'});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="go"]').click();
  await expect(page.locator('#inspector-content .standard-result').filter({hasText:'measured'})).toContainText('and minutes, as stated, with minutes_low and minutes_high');
  expect(errors).toEqual([]);
});
