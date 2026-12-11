/** A TABLE WHOSE ROWS ARE NOT KEPT IN THE PROJECT says which file to choose again (2026-12-11). A worked example whose
 *  source's terms allow no copy (PSMSL's tide-gauge records) keeps the table's settings and where it was read from, and
 *  not its rows. Before, the run said only "Import a table before running.", as if nothing had ever been read. */
import {test,expect} from './fixtures.mjs';

const workflow={schema:'fieldwork/workflow/1',name:'Annual means',exampleId:'blank',outputId:'table',
  nodes:[
    {id:'records',type:'table_input',x:40,y:40,params:{label:'Annual means',keys:['psmsl_id','year'],valueField:'msl_mm',unit:'millimetre',
      source:{filename:'145.rlrdata',bytes:2299,rows:95},
      data:{kind:'data-table',keys:['psmsl_id','year'],valueField:'msl_mm',unit:'millimetre',rows:[],source:{filename:'145.rlrdata',bytes:2299,rows:95}}}},
    {id:'table',type:'table_output',x:320,y:40,params:{label:'Point table'}}],
  edges:[{id:'e1',from:'records',to:'table',port:'table'}]};

test('a table whose rows are not kept names the file to choose again',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  const notice=page.locator('#workflow-state').locator('..');
  await expect(page.locator('body')).toContainText('rows are not kept in the project',{timeout:20000});
  await expect(page.locator('body')).toContainText('145.rlrdata');
  await expect(notice).not.toContainText('Import a table before running');
});
