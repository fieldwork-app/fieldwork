import {test,expect} from './fixtures.mjs';

// AGE STANDARDIZATION IN RATE'S DIALOG (fepi-3, 0.236): chosen, its columns picked from the records and from the reference
// connected on `reference`, previewed beside the crude rate, kept on Apply, said in the step's sentence and beside the
// table after a run; and a reference connected with no standardization chosen stops the run with the reason.
const melted=(name,keys,valueFields,rowsOf)=>{const rows=rowsOf.flatMap(r=>valueFields.map((f,i)=>({key:{...Object.fromEntries(keys.map((k,j)=>[k,r[j]])),measure:f},value:r[keys.length+i]})));
  return {label:name,keys:[...keys,'measure'],valueField:'value',wide:{keys,valueFields,measureKey:'measure'},
    data:{kind:'data-table',keys:[...keys,'measure'],valueField:'value',rowCount:rows.length,missingValueCount:0,rows,wide:{keys,valueFields,measureKey:'measure'}}};};
const workflow=params=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Standardized',nodes:[
  {id:'t',type:'table_input',x:20,y:20,params:melted('Deaths by area and age',['area','age'],['deaths','people'],[['A','young',10,1000],['A','old',40,1000],['B','young',5,500],['B','old',90,1500]])},
  {id:'ref',type:'table_input',x:20,y:260,params:melted('Reference',['age'],['deaths','people'],[['young',30,6000],['old',120,4000]])},
  {id:'r',type:'rate',x:380,y:20,params:{label:'Mortality',source:'table',numeratorField:'deaths',denominatorField:'people',groupBy:'area',
    denominatorUnit:'people',rateKind:'ratio',multiplier:1000,minimumDenominator:0,numeratorPeriod:'2025',denominatorVintage:'2025',...params}},
  {id:'out',type:'table_output',x:700,y:20,params:{label:'Mortality table'}}],
  edges:[{id:'e',from:'t',to:'r',port:'records'},{id:'e1',from:'ref',to:'r',port:'reference'},{id:'e2',from:'r',to:'out',port:'table'}]});
const open=async(page,wf)=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'s.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
};

test('Rate standardizes directly by age: chosen in the dialog, previewed, applied, and said beside the table',async({page})=>{
  await open(page,workflow({}));
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await dialog.locator('#rate-standardize').selectOption('direct');
  await dialog.locator('#rate-stratum').selectOption('age');
  await dialog.locator('#rate-reference-stratum').selectOption('age');
  await dialog.locator('#rate-reference-people').selectOption('people');
  await expect(dialog.locator('#rate-reference-events')).toHaveCount(0);
  await expect(dialog.locator('[data-rate-standardized]').first()).toHaveText('22');
  await expect(dialog.locator('[data-rate-standardized]').nth(1)).toHaveText('30');
  await dialog.locator('#rate-interval').check();
  await expect(dialog.locator('[data-rate-resolved]')).toContainText('Over every group, 26.8 per 1,000 people (95% interval 22.31 to 32.16), against 36.25 crude');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect(params).toMatchObject({standardize:'direct',stratumField:'age',referenceStratumColumn:'age',referencePopulationColumn:'people',interval:true});
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('standardized directly by age against the reference connected with its 95% interval');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Mortality table').click();
  await expect(page.locator('#result-statement')).toContainText('Standardized directly by age');
});

test('indirectly, the reference\'s events are asked for and the ratio is said; a reference with no standardization stops the run',async({page})=>{
  await open(page,workflow({standardize:'indirect',stratumField:'age',referenceStratumColumn:'age',referencePopulationColumn:'people',referenceEventsColumn:'deaths'}));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Mortality table').click();
  await expect(page.locator('#result-statement')).toContainText('145 observed and 82.5 expected: 1.758');
  await open(page,workflow({}));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run failed',{timeout:60000});
  await expect(page.locator('#toast')).toContainText('no standardization is chosen');
});

test('chosen before a reference is connected, the preview shows the crude rates and says what is missing, and Apply keeps it',async({page})=>{
  const wf=workflow({});wf.edges=wf.edges.filter(e=>e.port!=='reference');
  await open(page,wf);
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await dialog.locator('#rate-standardize').selectOption('direct');
  await expect(dialog.locator('[data-rate-reference-missing]')).toContainText('Connect a reference table');
  await expect(dialog.locator('[data-rate-resolved]')).toContainText('once a reference table is connected');
  await expect(dialog.locator('[data-rate-standardized]')).toHaveCount(0);
  await expect(dialog.locator('.relate-shares tbody tr').nth(1)).toContainText('47.5');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect(params.standardize).toBe('direct');
  // Choosing no standardization again drops its settings.
  await page.locator('#inspector-content #configure-step').click();
  await dialog.locator('#rate-standardize').selectOption('');
  await dialog.locator('#config-apply').click();
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect(after.standardize).toBeUndefined();expect(after.stratumField).toBeUndefined();
});
