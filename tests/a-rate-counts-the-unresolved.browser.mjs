import {test,expect} from './fixtures.mjs';

// THE CASES WHOSE OUTCOME IS NOT YET KNOWN, IN RATE'S DIALOG (fepi-3, 0.236): offered for a proportion, previewed beside
// each rate with the figure among the outcomes known, kept on Apply, said in the step's sentence and beside the table
// after a run, and not offered for a ratio.
test('Rate counts the unresolved: previewed, applied, said beside the table, and not offered for a ratio',async({page})=>{
  const rows=[['A',30,100,40],['B',10,50,0]].flatMap(([district,deaths,cases,held])=>[
    {key:{district,measure:'deaths'},value:deaths},{key:{district,measure:'cases'},value:cases},{key:{district,measure:'in hospital'},value:held}]);
  const table={id:'t',type:'table_input',x:20,y:20,params:{label:'Cases',keys:['district','measure'],valueField:'value',
    wide:{keys:['district'],valueFields:['deaths','cases','in hospital'],measureKey:'measure'},
    data:{kind:'data-table',keys:['district','measure'],valueField:'value',rowCount:rows.length,missingValueCount:0,rows}}};
  const rate={id:'r',type:'rate',x:380,y:20,params:{label:'Case fatality',source:'table',numeratorField:'deaths',denominatorField:'cases',
    groupBy:'district',denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:0,numeratorPeriod:'2025',denominatorVintage:'2025'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Rate',nodes:[table,rate,{id:'out',type:'table_output',x:700,y:20,params:{label:'Case fatality table'}}],edges:[{id:'e',from:'t',to:'r',port:'records'},{id:'e2',from:'r',to:'out',port:'table'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await dialog.locator('#rate-unresolved').selectOption('in hospital');
  const first=dialog.locator('.relate-shares tbody tr').nth(0);
  await expect(first).toContainText('40');await expect(first).toContainText('50');
  await expect(dialog.locator('[data-rate-resolved]')).toContainText('40 of 150 cases have no outcome yet');
  await dialog.locator('#rate-kind').selectOption('ratio');
  await expect(dialog.locator('#rate-unresolved')).toHaveCount(0);
  await dialog.locator('#rate-kind').selectOption('proportion');
  await dialog.locator('#rate-unresolved').selectOption('in hospital');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect(params.unresolvedField).toBe('in hospital');
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('among the outcomes known, in hospital counting those not yet known');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Case fatality table').click();
  await expect(page.locator('#result-statement')).toContainText('among the 110 whose outcome is known, 36.36 per 100 people');
});
