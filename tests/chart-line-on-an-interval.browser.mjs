import {test,expect} from './fixtures.mjs';
import {runOpened} from './run-opened.mjs';

// A PROPORTION WITH ITS INTERVAL, DRAWN WITH A LINE AT A VALUE (0.220; experiment 245): Rate gives each study's share
// with its 95% interval, Chart draws the whiskers, and its dialog offers the line in the estimates' words.
test('Rate\'s intervals drawn by Chart, with a line across them offered in Configure',async({page})=>{
  const table={id:'t',type:'table_input',x:20,y:20,params:{label:'Studies',keys:['study','measure'],valueField:'value',
    wide:{keys:['study'],valueFields:['resistant','tested'],measureKey:'measure'},
    data:{kind:'data-table',keys:['study','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{study:'A',measure:'resistant'},value:5},{key:{study:'A',measure:'tested'},value:40},
        {key:{study:'B',measure:'resistant'},value:150},{key:{study:'B',measure:'tested'},value:1000}]}}};
  const rate={id:'r',type:'rate',x:300,y:20,params:{label:'Resistance',source:'table',tableForm:'long',measureKey:'measure',
    numeratorField:'resistant',denominatorField:'tested',groupBy:'study',denominatorUnit:'people',rateKind:'proportion',
    multiplier:100,minimumDenominator:0,numeratorPeriod:'2019',denominatorVintage:'2019',interval:true}};
  const chart={id:'c',type:'chart_output',x:600,y:20,params:{label:'Resistance by study',renderer:'vega-lite'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Interval',nodes:[table,rate,chart],
    edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'r',to:'c',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await runOpened(page);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="c"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#chart-config');
  await expect(dialog.locator('#chart-level-at option[value="mean"]')).toHaveText('At the mean of the estimates');
  await dialog.locator('#chart-level-at').selectOption('value');
  await expect(dialog.locator('#chart-level-past')).toHaveCount(0);
  await dialog.locator('#chart-level-value').fill('20');await dialog.locator('#chart-level-value').press('Tab');
  await dialog.locator('#chart-level-label').fill('Threshold');await dialog.locator('#chart-level-label').press('Tab');
  await expect(dialog.locator('#chart-config-preview')).toContainText('Threshold');
});
