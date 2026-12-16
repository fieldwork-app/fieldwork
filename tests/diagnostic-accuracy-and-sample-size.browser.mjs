import {test,expect} from './fixtures.mjs';
import {blankWorkflow} from '../build/study-area.js';

// A TEST AGAINST ITS REFERENCE, AND HOW MANY TO STUDY, from Study design's dialog to the two-by-two (the practitioner,
// 2026-12-15: "when appropriate can we add sensitivity and specificity, PPV to 2x2 computation?"; "Can we also add a
// sample size calculator perhaps in study design widget?"; "Agree with study design based approach").
const row=(test,truth,value)=>({key:{test,truth},value});
const TABLE={kind:'data-table',keys:['test','truth'],valueField:'n',rowCount:4,missingValueCount:0,
  rows:[row('positive','present',90),row('positive','absent',30),row('negative','present',10),row('negative','absent',870)]};
const open=async page=>{
  const w=blankWorkflow();
  w.nodes=[{id:'design',type:'study_design',x:40,y:40,params:{label:'Study design',design:'cohort',period:'',unitOfAnalysis:'',note:''}},
    {id:'cells',type:'table_input',x:40,y:240,params:{label:'Cells',keys:['test','truth'],valueField:'n',data:TABLE}},
    {id:'tbt',type:'two_by_two',x:360,y:120,params:{label:'Test against reference',exposureColumn:'test',exposed:'positive',
      unexposed:'negative',outcomeColumn:'truth',caseValue:'present',nonCaseValue:'absent',level:95}},
    {id:'out',type:'table_output',x:680,y:120,params:{label:'The table',inputMode:'table'}}];
  w.edges=[{id:'e1',from:'cells',to:'tbt',port:'records'},{id:'e2',from:'design',to:'tbt',port:'design'},{id:'e3',from:'tbt',to:'out',port:'table'}];
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'design.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="design"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#study-design-dialog')).toBeVisible();
};
const run=async page=>{await page.locator('#run-button').click();await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});};
const estimates=page=>page.locator('.two-by-two-estimates tbody th');

test('a diagnostic accuracy design reports sensitivity and specificity, and the predictive values once enrolment allows',async({page})=>{
  await open(page);
  const dialog=page.locator('#study-design-dialog');
  await dialog.locator('[name="design-kind"][value="diagnostic-accuracy"]').check();
  await expect(dialog.locator('[data-design-measure]')).toHaveCount(2);
  await expect(dialog).toContainText('How people were enrolled is not stated');
  // The enrolment question is among this design's pages.
  for(let i=0;i<12&&!(await dialog.locator('[data-question="DA1"]').count());i++)await dialog.locator('#design-next').click();
  await dialog.locator('[data-answer="DA1"][value="DA1.1"]').check();
  await dialog.locator('#config-apply').click();
  await run(page);
  await page.locator('[data-view="results"]').click();
  await expect(estimates(page)).toHaveText(['sensitivity','specificity','positive predictive value','negative predictive value']);
  await expect(page.locator('.two-by-two-estimates')).toContainText('exact (Clopper-Pearson)');
});

test('How many to study follows the design: cases and controls for a case-control study, and the sentence carries each input',async({page})=>{
  await open(page);
  const dialog=page.locator('#study-design-dialog');
  const fold=dialog.locator('[data-sample-size]');
  await fold.locator('summary').click();
  await expect(fold.locator('[data-sample-kind] option')).toHaveText(['None','Two groups compared']);
  await dialog.locator('[name="design-kind"][value="case-control"]').check();
  await dialog.locator('[data-sample-size] summary').click();
  await dialog.locator('[data-sample-kind]').selectOption({label:'Cases and controls'});
  await expect(dialog.locator('#sample-confidencePercent')).toHaveValue('95');
  await expect(dialog.locator('#sample-powerPercent')).toHaveValue('80');
  await expect(dialog.locator('[data-sample-missing]')).toContainText('exposure among controls');
  await dialog.locator('#sample-baselinePercent').fill('40');
  await dialog.locator('#sample-effect').fill('10');
  const table=dialog.locator('.design-sample-table tbody tr');
  await expect(table).toHaveCount(3);
  await expect(table.first()).toContainText('Kelsey');
  await expect(table.first()).toContainText('34');
  await expect(dialog.locator('[data-sample-sentence]')).toContainText('an odds ratio of 10 against 40% of controls exposed, with 80% power');
  await dialog.locator('#config-apply').click();
  await run(page);
  // The Methods note carries the sentence.
  await page.locator('[data-view="notes"]').click();
  await expect(page.locator('[data-notes-panel="notes"]')).toContainText('20 cases and 20 controls by Fleiss with a continuity correction');
  // An ecological study says why it has none.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="design"]').click();
  await page.locator('#configure-step').click();
  await dialog.locator('[name="design-kind"][value="ecological"]').check();
  await dialog.locator('[data-sample-size] summary').click();
  await expect(dialog.locator('[data-sample-size]')).toContainText('counts groups already defined');
});

test('How the sample was drawn sets the survey calculation: a simple random sample has no design effect and no clusters',async({page})=>{
  await open(page);
  const dialog=page.locator('#study-design-dialog');
  await dialog.locator('[name="design-kind"][value="cross-sectional"]').check();
  await dialog.locator('[data-sample-size] summary').click();
  await dialog.locator('[data-sample-kind]').selectOption({label:'A survey’s proportion'});
  await expect(dialog.locator('[data-sample-sampling]')).toContainText('How was the sample drawn');
  await dialog.locator('#sample-population').fill('10000');
  await dialog.locator('#sample-expectedPercent').fill('50');
  await dialog.locator('#sample-designEffect').fill('2');
  await dialog.locator('#sample-clusters').fill('10');
  await expect(dialog.locator('[data-sample-result]')).toContainText('740');
  for(let i=0;i<14&&!(await dialog.locator('[data-question="X4"]').count());i++)await dialog.locator('#design-next').click();
  await dialog.locator('[data-answer="X4"][value="X4.1"]').check();
  for(let i=0;i<14&&!(await dialog.locator('[data-sample-size]').count());i++)await dialog.locator('#design-back').click();
  await expect(dialog.locator('#sample-designEffect')).toHaveCount(0);
  await expect(dialog.locator('#sample-clusters')).toHaveCount(0);
  await expect(dialog.locator('[data-sample-sampling]')).toContainText('simple random');
  await expect(dialog.locator('[data-sample-result]')).toContainText('370');
});
