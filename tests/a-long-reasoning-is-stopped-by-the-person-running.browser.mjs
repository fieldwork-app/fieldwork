import {test,expect} from './fixtures.mjs';

/** A LONG REASONING IS STOPPED BY THE PERSON RUNNING, NOT BY THE CLOCK (0.228, 2026-12-12). A 45 s timeout stopped the
 *  reasoner and asked for a smaller dataset, with no decision behind it; the practitioner removed it. While the reasoner
 *  holds a call, the run's panel offers Stop the reasoner, and stopping says what happened. Here the reasoner's worker
 *  never answers. */
test.use({serviceWorkers:'block'});
const box={type:'Polygon',coordinates:[[[29,1],[29.2,1],[29.2,1.2],[29,1.2],[29,1]]]};
const workflow={schema:'fieldwork/workflow/1',name:'Waits',exampleId:'blank',
  nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:box}},
    {id:'map',type:'map_output',x:320,y:20,params:{label:'Map',presentation:'plot'}}],
  edges:[{id:'e1',from:'area',to:'map',port:'area'}]};

test('a reasoner that does not answer is offered to stop, and stopping ends the run with what happened',async({page})=>{
  await page.route('**/build/reasoning-worker.js',route=>route.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>{};'}));
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  const stop=page.locator('#run-progress #reasoning-stop');
  await expect(stop).toBeVisible({timeout:15000});
  await stop.click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:10000});
  await expect(page.locator('#run-progress')).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('Stopped before the reasoner answered');
});
