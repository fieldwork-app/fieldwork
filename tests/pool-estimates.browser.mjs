/** POOL ESTIMATES ACROSS STUDIES THROUGH CONFIGURE… (experiment 245). Five made-up studies, one row each, read wide: the
 *  columns chosen, the pool previewed with its sentence, applied, run, and the pooled row in the result. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const studies=[['S1',12,100],['S2',3,40],['S3',0,30],['S4',25,150],['S5',8,60]];
const rows=studies.flatMap(([study,events,total])=>[
  {key:{study,measure:'events'},value:events},{key:{study,measure:'total'},value:total}]);
const data={kind:'data-table',keys:['study','measure'],valueField:'count',rows,rowCount:rows.length,missingValueCount:0};
const workflow={schema:'fieldwork/workflow/1',name:'Pooled resistance',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'t',type:'table_input',x:40,y:40,params:{label:'Studies',keys:['study','measure'],valueField:'count',data,
      wide:{keys:['study'],valueFields:['events','total'],measureKey:'measure'}}},
    {id:'p',type:'pool_estimates',x:320,y:40,params:{label:'Pooled',estimator:'paule-mandel',hartungKnapp:true}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Studies and the pool',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'p',port:'studies'},{id:'e2',from:'p',to:'shown',port:'table'}]};

test('studies are pooled through Configure…, previewed, applied and run',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'p.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  // A FIRST RUN hands the step its table, so the dialog can preview on it.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toBeVisible();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="p"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText('Not set up yet: choose the study, events and total columns in Configure…');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#pool-dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#pool-study').selectOption('study');
  await dialog.locator('#pool-events').selectOption('events');
  await dialog.locator('#pool-total').selectOption('total');
  await expect(dialog.locator('.select-preview-count')).toContainText('from 5 studies');
  await expect(dialog.locator('.select-preview-count')).toContainText('Pooled on the logit scale, random effects, Paule-Mandel, modified Hartung-Knapp interval.');
  await expect(dialog.locator('.select-preview-count')).toContainText('1 study has no events or all events');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText(
    'Pools events in total across each study, on the logit scale with a random effect: Paule-Mandel, modified Hartung-Knapp interval.');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await expect(page.getByText('Pooled, random effects').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/** THE BINOMIAL-NORMAL MODEL CHOSEN IN CONFIGURE…, and a study left out said on the result's Data quality (2026-12-09). */
test('the binomial-normal model is chosen, and a study left out is on the result\'s Data quality',async({page})=>{
  const errors=collectPageErrors(page);
  const more=[...rows,{key:{study:'S6',measure:'events'},value:9},{key:{study:'S6',measure:'total'},value:5}];
  const flow=structuredClone(workflow);
  flow.nodes[0].params.data={...data,rows:more,rowCount:more.length};
  flow.nodes[1].params={label:'Pooled',studyField:'study',eventsField:'events',totalField:'total',estimator:'paule-mandel',hartungKnapp:false};
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'p.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="p"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#pool-dialog');
  await dialog.locator('#pool-model').selectOption('binomial-normal');
  await expect(dialog.locator('#pool-estimator')).toHaveCount(0);
  await expect(dialog.locator('.select-preview-count')).toContainText('binomial-normal model, maximum likelihood, normal interval');
  await dialog.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText(
    'Pools events in total across each study, by the binomial-normal model, maximum likelihood, normal interval.');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-quality').click();
  await expect(page.locator('#data-quality [data-quality-findings]')).toContainText('S6 is left out: its events is more than its total.');
  expect(errors).toEqual([]);
});
