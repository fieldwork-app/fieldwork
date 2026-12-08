import {test,expect} from './fixtures.mjs';

// A 95% INTERVAL FOR A PROPORTION IN RATE'S DIALOG (0.220): offered for a proportion, previewed beside each rate, kept on
// Apply, and not offered for a ratio.
test('Rate offers a proportion its 95% interval, previews it, and offers none for a ratio',async({page})=>{
  const table={id:'t',type:'table_input',x:20,y:20,params:{label:'Studies',keys:['study','measure'],valueField:'value',
    wide:{keys:['study'],valueFields:['resistant','tested'],measureKey:'measure'},
    data:{kind:'data-table',keys:['study','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{study:'A',measure:'resistant'},value:5},{key:{study:'A',measure:'tested'},value:40},
        {key:{study:'B',measure:'resistant'},value:150},{key:{study:'B',measure:'tested'},value:1000}]}}};
  const rate={id:'r',type:'rate',x:380,y:20,params:{label:'Resistance',source:'table',numeratorField:'resistant',denominatorField:'tested',
    groupBy:'study',denominatorUnit:'people',rateKind:'proportion',multiplier:100,minimumDenominator:0,numeratorPeriod:'2019',denominatorVintage:'2019'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Rate',nodes:[table,rate],edges:[{id:'e',from:'t',to:'r',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'r.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="r"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#rate-config');
  await dialog.locator('#rate-interval').check();
  await expect(dialog.locator('.relate-shares tbody tr').nth(0)).toContainText('4.19 to 26.8, exact (Clopper-Pearson)');
  await expect(dialog.locator('.relate-shares tbody tr').nth(1)).toContainText('Wilson score');
  await dialog.locator('#rate-kind').selectOption('ratio');
  await expect(dialog.locator('#rate-interval')).toHaveCount(0);
  await dialog.locator('#rate-kind').selectOption('proportion');
  await dialog.locator('#rate-interval').check();
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='r').params);
  expect(params.interval).toBe(true);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('with its 95% interval');
});
