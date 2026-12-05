import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** CLASSIFYING WORKS (the practitioner, 2026-12-04: "a custom classification table so I can classify papers ... class_id,
 *  class_name, class_description ... either as single class or multi-class label"). A class table connected to Appraise
 *  works' classes input offers its classes, with their descriptions, for each work; one class a work or any number, as
 *  chosen; each kept with who and when, and the run's table and the classes mart carry them. */
const PASS='appraise-test-passphrase';
const at='2026-11-30T10:00:00.000Z';
const works=[
  {key:'10.1/a',doi:'10.1/a',title:'Bats in a mine',year:2021,authors:'Ann',ids:{},foundIn:['openalex'],authorships:[{name:'Ann',countries:['CD']}]},
  {key:'10.1/b',doi:'10.1/b',title:'Miners and fever',year:2022,authors:'Di',ids:{},foundIn:['openalex'],authorships:[{name:'Di',countries:['UG']}]}];
const search={query:{blocks:[[{concept:'c',term:'bats'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:2,reported:2}],works};
const table=(keys,rows)=>({kind:'data-table',keys,valueField:'n',rowCount:rows.length,missingValueCount:rows.length,
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]])),value:null}))});
const classes=table(['class_id','class_name','class_description'],[['res','Reservoir','Where the virus is kept'],
  ['spill','Spillover','How it reaches people'],['occ','Occupational','Work that brings people close']]);
const workflow={schema:'fieldwork/workflow/1',name:'Classify',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',data:table(['concept','term'],[['c','bats']])}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'classes',type:'table_input',x:300,y:250,params:{label:'Classes',keys:classes.keys,valueField:'n',data:classes}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works'}},
  {id:'byclass',type:'appraised_works_table',x:900,y:20,params:{label:'Classes of works',mart:'classes'}},
  {id:'out',type:'table_output',x:1200,y:20,params:{label:'Classes of works'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},
    {id:'k',from:'classes',to:'appraise',port:'classes'},{id:'c',from:'appraise',to:'byclass',port:'works'},{id:'d',from:'byclass',to:'out',port:'table'}]};

test.use({serviceWorkers:'block'});
test('a work is given classes from a connected class table, one or several, kept with who and when, and carried by the run',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'classify.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await expect(dialog).toBeVisible();
  const box=dialog.locator('[data-appraise-classes]');
  await expect(box).toContainText('Not classified.');
  await expect(box).toContainText('Where the virus is kept');
  await expect(box.locator('[data-keep-classes]')).toBeDisabled();
  await dialog.locator('#appraise-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');
  await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();

  // Any number of classes, by default: a box for each class, two kept for the first work.
  await expect(box.locator('[data-class="res"]')).toHaveAttribute('type','checkbox');
  await box.locator('[data-class="res"]').check();
  await box.locator('[data-class="spill"]').check();
  await box.locator('[data-keep-classes]').click();
  await expect(box.locator('[data-appraise-classes-in-force]')).toContainText('Reservoir; Spillover, by Test Practitioner');
  // One class a work: the classes become a list to choose one from (the practitioner, 2026-12-05: "make it a drop down
  // if single choice classification ... and checkbox if multi-class"), and the chosen class's description is shown.
  await dialog.locator('input[name="appraise-class-mode"][value="single"]').check();
  await expect(box.locator('input[data-class]')).toHaveCount(0);
  await dialog.locator('[data-appraise-work="10.1/b"]').click();
  const list=box.getByLabel('Class',{exact:true});
  await expect(list).toHaveValue('');
  await expect(box).not.toContainText('Where the virus is kept');
  await list.selectOption('occ');
  await expect(box.locator('[data-class-description]')).toHaveText('Work that brings people close');
  await box.locator('[data-keep-classes]').click();
  await expect(box.locator('[data-appraise-classes-in-force]')).toContainText('Occupational, by Test Practitioner');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='appraise').params);
  expect(params.classMode).toBe('single');
  expect(params.classificationsApplied).toBeUndefined();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('2 works classified, one class a work');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('2 works classified, of 2, into the 3 classes of the class table');
  await page.locator('.react-flow__node[data-id="byclass"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('3 rows, one per class of a work');
  expect(errors).toEqual([]);
});
