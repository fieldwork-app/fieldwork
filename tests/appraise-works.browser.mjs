import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** APPRAISE WORKS IN ITS DIALOG (experiment 232): full screen, the works by where they stand, a decision at each stage
 *  with the open identity's name, refused at full text with no reason, applied and read by a run, and one of its marts
 *  made by the step after it. Made-up works, as Find literature keeps them; no network. */
const PASS='appraise-test-passphrase';
const at='2026-11-30T10:00:00.000Z';
const works=[
  {key:'10.1/a',doi:'10.1/a',title:'Field epidemiology in Kenya',year:2021,authors:'Ann',issn:'1111-1111',journal:'Journal One',ids:{},foundIn:['openalex'],
    abstract:'An abstract about Kenya.',authorships:[{name:'Ann',countries:['KE']},{name:'Bo',countries:['UG']}]},
  {key:'10.1/b',doi:'10.1/b',title:'Outbreaks in Brazil',year:2022,authors:'Di',ids:{},foundIn:['openalex'],authorships:[{name:'Di',countries:['BR']}]}];
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:2,reported:2}],works};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Appraise',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works'}},
  {id:'countries',type:'appraised_works_table',x:900,y:20,params:{label:'Countries of works',mart:'countries'}},
  {id:'out',type:'table_output',x:1200,y:20,params:{label:'Countries'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},{id:'c',from:'appraise',to:'countries',port:'works'},
    {id:'d',from:'countries',to:'out',port:'table'}]};

test.use({serviceWorkers:'block'});
test('works are decided in a full-screen dialog, with who and when, and its marts are made after it',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'appraise.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('No work decided yet');
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await expect(dialog).toBeVisible();
  // THE WHOLE WINDOW, the one exception.
  const box=await dialog.boundingBox(),view=page.viewportSize();
  expect(box.width).toBeGreaterThanOrEqual(view.width-2);
  await expect(dialog.locator('[data-appraise-counts]')).toContainText('2 works, 2 not yet screened');
  await expect(dialog.locator('[data-appraise-abstract]')).toContainText('An abstract about Kenya.');
  await expect(dialog.locator('[data-appraise-doi]')).toHaveAttribute('href','https://doi.org/10.1/a');
  // NO IDENTITY, NO DECISION.
  await expect(dialog.locator('[data-appraise-identity]')).toContainText('Open your identity first');
  await expect(dialog.locator('[data-stage="title-abstract"][data-decide="include"]')).toBeDisabled();
  await dialog.locator('#appraise-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');
  await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();
  await expect(dialog).toContainText('Deciding as Test Practitioner');
  // KENYA: included on title and abstract for its setting, then excluded in full, refused first with no reason.
  await dialog.locator('[data-stage="title-abstract"][data-criterion="setting"]').check();
  await dialog.locator('[data-stage="title-abstract"][data-decide="include"]').click();
  // NOT RETRIEVED is a full text's only (an observation on PR #15, 2026-12-01): a title and abstract are always read.
  await expect(dialog.locator('[data-stage="title-abstract"][data-decide="not-retrieved"]')).toHaveCount(0);
  await expect(dialog.locator('[data-stage="full-text"][data-decide="not-retrieved"]')).toHaveCount(1);
  await expect(dialog.locator('[data-appraise-stage="title-abstract"] [data-appraise-in-force]')).toContainText('Included by Test Practitioner');
  await dialog.locator('[data-stage="full-text"][data-decide="exclude"]').click();
  await expect(dialog.locator('[role="alert"]')).toContainText('Say why it is excluded at full text');
  await dialog.locator('[data-stage="full-text"][data-criterion="outcome"]').check();
  await dialog.locator('[data-stage="full-text"][data-decide="exclude"]').click();
  await expect(dialog.locator('[data-appraise-stage="full-text"] [data-appraise-in-force]')).toContainText('Excluded by Test Practitioner');
  // CHANGED: included in full after all; the exclusion stays in its history.
  await dialog.locator('[data-stage="full-text"][data-criterion="population"]').check();
  await dialog.locator('[data-stage="full-text"][data-decide="include"]').click();
  await expect(dialog.locator('[data-appraise-stage="full-text"] .appraise-history li')).toHaveCount(2);
  // THE FLOW SO FAR (0.225), in PRISMA 2020's words.
  await expect(dialog.locator('[data-appraise-counts]')).toContainText('1 not yet screened');
  await expect(dialog.locator('[data-appraise-counts]')).toContainText('Reports assessed for eligibility 1');
  await expect(dialog.locator('[data-appraise-counts]')).toContainText('Reports included 1');
  await page.screenshot({path:'test-results/appraise-dialog.png'});
  await dialog.locator('#appraise-included-only').check();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('3 decisions on 1 works');
  await expect(page.locator('#inspector-content .standard-result')).toContainText('1 included. 1 not yet screened');
  // THE STEP ON THE CANVAS SAYS WHICH SUMMARY IT MAKES (the practitioner, 2026-12-02, naming it Appraisal summaries).
  await expect(page.locator('.react-flow__node[data-id="countries"]')).toContainText('One row per country of a work');
  await page.locator('.react-flow__node[data-id="countries"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('2 rows, one per country of a work');
  // THE DECISIONS ARE KEPT IN THE PAYLOAD STORE, not inline in local storage, and come back after a reload.
  const kept=await page.evaluate(()=>{const n=JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(x=>x.id==='appraise');
    return {inline:!!n.params.appraisal,ref:n.params.appraisalRef??''};});
  expect(kept).toEqual({inline:false,ref:expect.stringMatching(/^appraisal-3-/)});
  await page.reload();await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('3 decisions on 1 works');
  expect(errors).toEqual([]);
});

/** DECISIONS KEPT BEFORE ARE READ AS THEY WERE MADE (an outside review of 0.203 to 0.210, 2026-12-02): a "Not retrieved"
 *  decision was refused on opening, and one excluded for the retired reason "Full text not available" broke Configure. */
test('a workflow holding Not retrieved, and the retired reason, opens and shows both',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page),by={name:'Test Practitioner'};
  const decisions=[
    {work:'10.1/a',stage:'title-abstract',decision:'include',reasons:[],by,at},
    {work:'10.1/a',stage:'full-text',decision:'not-retrieved',reasons:[],by,at},
    {work:'10.1/b',stage:'title-abstract',decision:'include',reasons:[],by,at},
    {work:'10.1/b',stage:'full-text',decision:'exclude',reasons:['full-text-not-available'],by,at}];
  const held=structuredClone(workflow);held.nodes.find(n=>n.id==='appraise').params.appraisal={decisions};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'appraise.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(held))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await expect(dialog).toBeVisible();
  await dialog.locator('[data-appraise-work="10.1/a"]').click();
  await expect(dialog.locator('[data-appraise-stage="full-text"] [data-appraise-in-force]')).toContainText('Not retrieved');
  await dialog.locator('[data-appraise-work="10.1/b"]').click();
  await expect(dialog.locator('[data-appraise-stage="full-text"] [data-appraise-in-force]')).toContainText('Full text not available');
  expect(errors).toEqual([]);
});
