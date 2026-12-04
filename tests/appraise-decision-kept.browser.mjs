import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE PRACTITIONER, 2026-12-04, on Edge for Windows: "after I click on Include based on Genre, the checkbox for Genre
 *  becomes unchecked. Decisions should persist for the duration of a session and once changes are made there should be a
 *  reminder to the user to backup the project." The reasons of the decision in force stay ticked, after deciding and on
 *  coming back to the work; Apply with new decisions in a project with no copy outside this browser reminds to back up. */
const PASS='appraise-test-passphrase';
const at='2026-11-30T10:00:00.000Z';
const works=[
  {key:'10.1/a',doi:'10.1/a',title:'Field epidemiology in Kenya',year:2021,authors:'Ann',ids:{},foundIn:['openalex'],authorships:[{name:'Ann',countries:['KE']}]},
  {key:'10.1/b',doi:'10.1/b',title:'Outbreaks in Brazil',year:2022,authors:'Di',ids:{},foundIn:['openalex'],authorships:[{name:'Di',countries:['BR']}]}];
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:2,reported:2}],works};
const workflow={schema:'fieldwork/workflow/1',name:'Appraise',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'}]};

test.use({serviceWorkers:'block'});
test('a decision keeps its reasons ticked, is kept as it is made, and Apply gives the decisions to the steps after',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Field epidemiology review');
  await page.locator('#project-create').click();
  await expect(page.locator('#project-safety')).toHaveAttribute('data-safety','at-risk');
  // Read into the project just made, as a workflow of its own.
  const projectId=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-projects-v1'))[0].id);
  await page.locator('#workflow-file').setInputFiles({name:'appraise.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...workflow,projectId}))});
  await expect(page.locator('#project-safety')).toHaveAttribute('data-safety','at-risk');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await dialog.locator('#appraise-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');
  await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();

  const genre=dialog.locator('[data-stage="title-abstract"][data-criterion="genre"]');
  await genre.check();
  await dialog.locator('#appraise-words-title-abstract').fill('An evaluation of a training programme');
  await dialog.locator('[data-stage="title-abstract"][data-decide="include"]').click();
  await expect(dialog.locator('[data-appraise-stage="title-abstract"] [data-appraise-in-force]')).toContainText('Included by Test Practitioner');
  await expect(genre).toBeChecked();
  await expect(dialog.locator('#appraise-words-title-abstract')).toHaveValue('An evaluation of a training programme');
  // Away to the other work, which has no decision, and back.
  await dialog.locator('[data-appraise-work="10.1/b"]').click();
  await expect(dialog.locator('[data-stage="title-abstract"][data-criterion="genre"]')).not.toBeChecked();
  await dialog.locator('[data-appraise-work="10.1/a"]').click();
  await expect(dialog.locator('[data-stage="title-abstract"][data-criterion="genre"]')).toBeChecked();

  // A TAG ON THE ROW once a work is decided (the practitioner, 2026-12-04: "Once Exclude or Include is clicked the article
  // row on the left panel list of articles should have a tag"); none on a work not yet screened.
  const row=k=>dialog.locator(`[data-appraise-work="${k}"]`);
  await expect(row('10.1/a').locator('[data-appraise-tag]')).toHaveText('✓ Included on title and abstract');
  await expect(row('10.1/b').locator('[data-appraise-tag]')).toHaveCount(0);
  await row('10.1/b').click();
  await dialog.locator('[data-stage="title-abstract"][data-decide="exclude"]').click();
  await expect(row('10.1/b').locator('[data-appraise-tag]')).toHaveText('✕ Excluded at title and abstract');
  // Read at 14 px or more, at AA contrast against the row behind it.
  for(const k of ['10.1/a','10.1/b']){
    const tag=row(k).locator('[data-appraise-tag]');
    const size=await tag.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
    expect(size).toBeGreaterThanOrEqual(14);
    for(const scheme of ['dark','light']){
      await page.emulateMedia({colorScheme:scheme});
      const contrast=await tag.evaluate(el=>{
        const parse=v=>(v.match(/\d+(\.\d+)?/g)||[0,0,0]).slice(0,3).map(Number);
        const L=c=>{const [r,g,b]=c.map(v=>{const s=v/255;return s<=.03928?s/12.92:((s+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
        const style=getComputedStyle(el),a=L(parse(style.color)),b=L(parse(style.backgroundColor));
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
      expect(contrast,`${k} in ${scheme}`).toBeGreaterThan(4.5);
    }
  }

  // KEPT AS MADE, GIVEN ON APPLY (the practitioner, 2026-12-04: "Appraise works decision - saved as an exception to usual
  // Apply step. Apply here merely sets the current state of the warehouse"). Closed without Apply, nothing is asked and
  // both decisions are on the node; the steps after are given none of them until Apply.
  const params=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='appraise').params);
  // The decisions themselves are held by digest, apart from the workflow (appraisalRef).
  expect((await params()).appraisalRef).toBeTruthy();
  expect((await params()).applied).toBe(0);
  await dialog.locator('#config-close').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#toast')).toContainText('Back up');
  await expect(page.locator('#inspector-content')).toContainText('2 decisions on 2 works');
  await expect(page.locator('#inspector-content')).toContainText('2 decisions not yet applied');
  await page.locator('#inspector-content #configure-step').click();
  await expect(dialog.locator('[data-appraise-work="10.1/a"] [data-appraise-tag]')).toHaveText('✓ Included on title and abstract');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  expect((await params()).applied).toBeUndefined();
  await expect(page.locator('#inspector-content')).toContainText('2 decisions on 2 works');
  await expect(page.locator('#inspector-content')).not.toContainText('not yet applied');
  expect(errors).toEqual([]);
});
