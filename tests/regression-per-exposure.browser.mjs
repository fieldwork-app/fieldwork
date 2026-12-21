/** ONE REGRESSION, ONE MODEL PER SHIFT. Experiment 185, stage 2: the Inspector offers Relate's shift columns as more
 *  exposures, each ticked column is its own model on its own rows, and the models come out as one table. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {cases,satellite} from './fixtures/lag-weeks.mjs';

const input=(id,label,table,y)=>({id,type:'table_input',x:40,y,params:{label,keys:table.keys,valueField:table.valueField,data:table}});
const workflow={schema:'fieldwork/workflow/1',name:'Cases and temperature weeks earlier',exampleId:'blank',outputId:'shown',
  nodes:[input('cases','Weekly cases',cases,40),input('sat','Land surface temperature',satellite,220),
    {id:'lags',type:'relate_table',x:320,y:120,params:{label:'Temperature at each shift',on:'municipio',bring:'LST_Day_1km',
      within:{date:'data_iniSE',start:'period_start',end:'period_end'},shifts:[0,-7,-14,7]}},
    {id:'models',type:'regression',x:600,y:120,params:{label:'Cases on temperature',family:'poisson',outcome:'casos',
      exposure:{column:'LST_Day_1km_0d',as:'numeric'},adjust:[],strata:'municipio',errors:'overdispersed'}},
    {id:'shown',type:'table_output',x:880,y:120,params:{label:'Rate ratios at each shift'}},
    {id:'plot',type:'chart_output',x:880,y:300,params:{label:'Rate ratio at each shift'}}],
  edges:[{id:'e1',from:'cases',to:'lags',port:'records'},{id:'e2',from:'sat',to:'lags',port:'related'},
    {id:'e3',from:'lags',to:'models',port:'records'},{id:'e4',from:'models',to:'shown',port:'table'},
    {id:'e5',from:'models',to:'plot',port:'records'}]};
const upload=page=>page.locator('#workflow-file').setInputFiles({name:'lags.json',mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify(workflow))});
const run=async page=>{await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});};

test('the shift columns are offered as more exposures, and each ticked one is its own model',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await upload(page);
  await run(page);
  await page.locator('.react-flow__node[data-id="models"]').click();
  // THE STANDARD INSPECTOR (experiment 186): the settings are in Configure…, and the Inspector says them in a sentence.
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('Poisson regression of casos on LST_Day_1km_0d');
  await page.locator('#configure-step').click();
  const also=page.locator('#reg-exposures');
  await expect(also.locator('legend')).toHaveText('Also fit, one model each, with');
  // The other shifts are offered; the exposure itself, the outcome and the strata are not.
  for(const c of ['LST_Day_1km_-7d','LST_Day_1km_-14d','LST_Day_1km_+7d'])
    await expect(also.locator(`input[value="${c}"]`)).toBeVisible();
  for(const c of ['LST_Day_1km_0d','casos','municipio'])await expect(also.locator(`input[value="${c}"]`)).toHaveCount(0);
  for(const c of ['LST_Day_1km_-7d','LST_Day_1km_-14d','LST_Day_1km_+7d']){
    await page.locator(`#reg-exposures input[value="${c}"]`).check();
    await expect(page.locator(`#reg-exposures input[value="${c}"]`)).toBeChecked();
  }
  // AN ADJUSTMENT CAN FOLLOW THE SHIFT once there are several models.
  await page.locator('#reg-adjust-add').selectOption('mes');
  await expect(page.locator('[data-reg-follow="mes"]')).toHaveCount(1);
  await page.locator('[data-reg-adjust-remove="mes"]').click();
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('once for each of 4 exposure columns');
  // The chart is offered the models' keys, the shift among them, before any run.
  await page.locator('.react-flow__node[data-id="plot"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#chart-key-column option[value="shift_days"]')).toHaveCount(1);
  await page.locator('#config-cancel').click();
  await run(page);
  await page.locator('[data-view="results"]').click();
  const results=page.locator('#results, main').first();
  await expect(results).toContainText('4 Poisson regressions of casos, one per exposure column and each on its own rows');
  await expect(results).toContainText('none adjusted for the number of comparisons');
  await expect(results).toContainText('shift_days');
  // IN THE NOTES, THE CHART ON SCREEN (the practitioner, 2026-11-12, of Brazil): estimates with their intervals are drawn
  // as the figure the SVG download gives, and described as estimates, not bars.
  await page.locator('[data-view="notes"]').click();
  const chart=page.locator('#notes-view .notes-figure[data-figure="chart"]');
  await expect(chart.locator('svg').first()).toBeVisible({timeout:15000});
  await expect(page.locator('#notes-view')).toContainText(/4 estimates with their 95% intervals/);
  await expect(page.locator('#notes-view')).not.toContainText('choose it under Chart enhancement');
  await page.locator('[data-view="results"]').click();
  // Unticking all but the exposure goes back to the single model.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  for(const c of ['LST_Day_1km_-7d','LST_Day_1km_-14d','LST_Day_1km_+7d'])
    await page.locator(`#reg-exposures input[value="${c}"]`).uncheck();
  await page.locator('#config-apply').click();
  await run(page);
  await page.locator('[data-view="results"]').click();
  await expect(results).toContainText('Poisson regression of casos on LST_Day_1km_0d');
  expect(errors).toEqual([]);
});

/** MANY EXPOSURES ADJUSTED TOGETHER THROUGH CONFIGURE… (stat-3, Regression 0.14.0): the choice is offered only with
 *  several exposure columns; Benjamini and Hochberg chosen, the settings and the result say so, and q is a statistic. */
test('with several exposures, each exposure\'s p is adjusted by Benjamini and Hochberg through Configure…',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await upload(page);
  await run(page);
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#reg-multiplicity')).toHaveCount(0);
  for(const c of ['LST_Day_1km_-7d','LST_Day_1km_-14d'])await page.locator(`#reg-exposures input[value="${c}"]`).check();
  await expect(page.locator('#reg-multiplicity')).toHaveValue('none');
  await page.locator('#reg-multiplicity').selectOption('fdr');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText("each exposure's p adjusted over them by Benjamini and Hochberg's method");
  await run(page);
  await page.locator('[data-view="results"]').click();
  const results=page.locator('#results, main').first();
  await expect(results).toContainText("Each exposure's p adjusted over the 3 exposure terms by Benjamini and Hochberg's method");
  await expect(results).toContainText('intervals are not adjusted');
  await expect(results).not.toContainText('none adjusted for the number of comparisons');
  expect(errors).toEqual([]);
});

/** ONE DECLARED INTERACTION THROUGH CONFIGURE… (ds-7, Regression 0.15.0): offered only once a variable is adjusted for,
 *  none by default; chosen, the settings and the result say so; the variable removed, the interaction goes with it. */
test('the exposure\'s effect is allowed to differ by a variable adjusted for, through Configure…',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await upload(page);
  await run(page);
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#reg-interaction')).toHaveCount(0);
  await page.locator('#reg-adjust-add').selectOption('mes');
  await expect(page.locator('#reg-interaction')).toHaveValue('');
  await page.locator('#reg-interaction').selectOption('mes');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('its effect allowed to differ by mes (an interaction)');
  await run(page);
  await page.locator('[data-view="results"]').click();
  const results=page.locator('#results, main').first();
  await expect(results).toContainText('The effect of LST_Day_1km_0d is allowed to differ by mes (an interaction)');
  await expect(results).toContainText(/for LST_Day_1km_0d, where mes is /);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await page.locator('[data-reg-adjust-remove="mes"]').click();
  await expect(page.locator('#reg-interaction')).toHaveCount(0);
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).not.toContainText('an interaction');
  expect(errors).toEqual([]);
});

/** NEGATIVE BINOMIAL THROUGH CONFIGURE… (Regression 0.16.0): the family offered beside Poisson, its strata and offset
 *  kept, the scaled and HAC intervals not offered; the result says what alpha is. */
test('negative binomial is chosen in Configure…, keeps the strata, and the result says what alpha is',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await upload(page);
  await run(page);
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#reg-family').selectOption('negbin');
  await expect(page.locator('#reg-strata')).toHaveValue('municipio');
  await expect(page.locator('#reg-errors option[value="overdispersed"]')).toHaveCount(0);
  await expect(page.locator('#reg-errors option[value="hac"]')).toHaveCount(0);
  await page.locator('#reg-errors').selectOption('wald');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('Negative binomial regression of casos on LST_Day_1km_0d');
  await run(page);
  await page.locator('[data-view="results"]').click();
  const results=page.locator('#results, main').first();
  // These synthetic counts vary less than Poisson allows within municipalities (Pearson dispersion 0.30): alpha's
  // maximum is at 0, said as such. Alpha and k are held to statsmodels in tests/regression-negative-binomial.test.mjs.
  await expect(results).toContainText('Alpha is 0: the counts vary no more than a Poisson model allows');
  expect(errors).toEqual([]);
});

/** THE OUTCOME ALONE THROUGH CONFIGURE… (Regression 0.17.0): offered for counts; ticked, the exposure, its
 *  adjustments and strata go, and the result gives the mean count. */
test('no exposure is ticked in Configure…, and the result gives the outcome\'s mean alone',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await upload(page);
  await run(page);
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#reg-errors').selectOption('profile');
  await page.locator('#reg-no-exposure').check();
  await expect(page.locator('#reg-exposure')).toHaveCount(0);
  await expect(page.locator('#reg-strata')).toHaveCount(0);
  await expect(page.locator('#reg-offset')).toHaveCount(1);
  // A LIKELIHOOD-RATIO INTERVAL ON THE OUTCOME ALONE (Regression 0.17.5): holding its one coefficient leaves the offset
  // to fit by itself, which the kernel now does, so the option stays offered and the setting is kept.
  await expect(page.locator('#reg-errors option[value="profile"]')).toHaveCount(1);
  await expect(page.locator('#reg-errors')).toHaveValue('profile');
  // EXCEPT UNDER A NEGATIVE BINOMIAL, which fits alpha beside the columns and has no fit for alpha without one: there
  // the interval falls back to Wald, and the option comes back when the family does.
  await page.locator('#reg-family').selectOption('negbin');
  await expect(page.locator('#reg-errors option[value="profile"]')).toHaveCount(0);
  await expect(page.locator('#reg-errors')).toHaveValue('wald');
  await page.locator('#reg-family').selectOption('poisson');
  await page.locator('#reg-errors').selectOption('profile');
  // AND THE PREVIEW NAMES ONLY WHAT THE MODEL READS: not the exposure column it was told to leave out.
  await expect(page.locator('#regression-config [data-config-section="preview"]')).toContainText('rows are usable by this model (casos).');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('Poisson regression of casos, with no exposure: its mean.');
  await run(page);
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#results, main').first()).toContainText(/Poisson regression of casos, with no exposure: mean count [\d.]+ \(95% [\d.]+ to [\d.]+\) per row/);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="models"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#reg-family').selectOption('logistic');
  await expect(page.locator('#reg-no-exposure')).toHaveCount(0);
  expect(errors).toEqual([]);
});
