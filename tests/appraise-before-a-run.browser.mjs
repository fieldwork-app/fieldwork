import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** APPRAISE WORKS WITH NO RUN BEHIND IT (the practitioner, 2026-12-02, a project of their own: terms, Find literature for
 *  each term with a search kept, Appraise works, and nothing after it). A workflow that displays nothing cannot run, so
 *  "run the workflow once" could not be done, and the dialog stood empty with that one line at its foot. The works come
 *  from the kept search itself, as a run would read them. Made-up works; no network. */
const at='2026-12-02T10:00:00.000Z';
const works=[{key:'10.1/a',doi:'10.1/a',title:'Bats near gold mines',year:2021,authors:'Ann',ids:{},foundIn:['openalex'],authorships:[{name:'Ann'}]},
  {key:'10.1/b',doi:'10.1/b',title:'Miners and fruit bats',year:2022,authors:'Di',ids:{},foundIn:['openalex'],authorships:[{name:'Di'}]}];
const search={query:{blocks:[[{concept:'reservoir',term:'bats'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:2,reported:2}],works};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'No output',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'reservoir',term:'bats'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'}]};

test.use({serviceWorkers:'block'});
test('Appraise works reads the kept search when the workflow has not run, and cannot',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'no-output.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-appraise-counts]')).toContainText('2 works, 2 not yet screened');
  await expect(dialog.locator('[data-appraise-work]')).toHaveCount(2);
  await expect(dialog.locator('.appraise-work h4')).toHaveText('Bats near gold mines');
  expect(errors).toEqual([]);
});

test('with no search to read, the dialog says what to do where it is seen',async({page})=>{
  const bare=structuredClone(workflow);delete bare.nodes[1].params.search;
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'bare.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bare))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  const said=dialog.locator('[data-appraise-nothing]');
  await expect(said).toContainText('search for the works first');
  // AT THE TOP of the window, not at its foot below an empty page.
  const box=await said.boundingBox(),frame=await dialog.boundingBox();
  expect(box.y-frame.y).toBeLessThan(200);
});
