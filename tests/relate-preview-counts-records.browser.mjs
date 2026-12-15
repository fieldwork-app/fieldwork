import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** RELATE'S PREVIEW COUNTS RECORDS (table-5, the table widgets audit, 2026-12-08; still open in the audit of audits,
 *  2026-12-11). A census read wide, two counties with three columns each, is held melted, six rows. The preview of
 *  Relate with it as the records said "6 rows. This is the table the next step reads", where the next step reads two
 *  counties. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'A wide table related',nodes:[
  {id:'p',type:'table_input',x:20,y:20,params:{label:'Census',keys:['county','measure'],valueField:'value',
    wide:{keys:['county'],valueFields:['total','male','female'],measureKey:'measure'},
    data:{kind:'data-table',keys:['county','measure'],valueField:'value',rowCount:6,missingValueCount:0,
      wide:{measureKey:'measure',subjectKeys:['county']},
      rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})]}}},
  {id:'c',type:'table_input',x:20,y:260,params:{label:'Cases',keys:['county'],valueField:'cases',
    data:{kind:'data-table',keys:['county'],valueField:'cases',rowCount:2,missingValueCount:0,
      rows:[{key:{county:'Alpha'},value:7},{key:{county:'Beta'},value:9}]}}},
  {id:'r',type:'relate_table',x:400,y:120,params:{label:'Cases beside the census',on:'county',bring:'cases',normalisation:'exact'}}],
  edges:[{id:'a',from:'p',to:'r',port:'records'},{id:'b',from:'c',to:'r',port:'related'}]};

test('Relate\'s preview of a wide table counts its records, not its melted rows',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#relate-config');
  await expect(dialog).toContainText('This is the table the next step reads');
  await expect(dialog).toContainText(/2 records\. This is the table the next step reads/);
  await expect(dialog).not.toContainText(/6 rows\. This is the table/);
  expect(errors).toEqual([]);
});
