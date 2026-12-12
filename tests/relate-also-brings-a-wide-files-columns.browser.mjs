import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** AND ALSO BRING OFFERS A WIDE FILE'S COLUMNS (table-4, 0.228 item 6). A census read wide, related to cases by county:
 *  Bring across offered total, male and female, and And also bring offered none of them, so a second column of numbers
 *  took a second Relate. Now the others are offered beside the one brought (the run: tests/relate-wide.test.mjs). */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Also bring a wide column',nodes:[
  {id:'c',type:'table_input',x:20,y:20,params:{label:'Cases',keys:['county'],valueField:'cases',
    data:{kind:'data-table',keys:['county'],valueField:'cases',rowCount:2,missingValueCount:0,
      rows:[{key:{county:'Alpha'},value:7},{key:{county:'Beta'},value:9}]}}},
  {id:'p',type:'table_input',x:20,y:260,params:{label:'Census',keys:['county','measure'],valueField:'value',
    wide:{keys:['county'],valueFields:['total','male','female'],measureKey:'measure'},
    data:{kind:'data-table',keys:['county','measure'],valueField:'value',rowCount:6,missingValueCount:0,
      wide:{measureKey:'measure',subjectKeys:['county']},
      rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})]}}},
  {id:'r',type:'relate_table',x:400,y:120,params:{label:'Census beside the cases',on:'county',bring:'total',normalisation:'exact'}}],
  edges:[{id:'a',from:'c',to:'r',port:'records'},{id:'b',from:'p',to:'r',port:'related'}]};

test('And also bring offers the wide file\'s other columns',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#relate-config');
  await expect(dialog).toBeVisible();
  const also=dialog.locator('#relate-also-bring input');
  const offered=await also.evaluateAll(boxes=>boxes.map(b=>b.value));
  expect(offered).toEqual(expect.arrayContaining(['male','female']));
  expect(offered).not.toContain('measure');
  expect(offered).not.toContain('total');
  await dialog.locator('#relate-also-bring input[value="female"]').check();
  await expect(dialog.locator('#relate-also-bring input[value="female"]')).toBeChecked();
  expect(errors).toEqual([]);
});
