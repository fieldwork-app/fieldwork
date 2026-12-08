import {test,expect} from './fixtures.mjs';
import {runOpened} from './run-opened.mjs';

// FOUND IN REVIEW OF 0.220 (PR #37): a chart set to colour the bars past its line, then given estimates with their
// intervals, said so in its Settings sentence; an interval chart draws no bars, and Configure… offers no such choice.
test('a line across estimates with their intervals is said without bars coloured past it',async({page})=>{
  const table={id:'t',type:'table_input',x:20,y:20,params:{label:'Studies',keys:['study','measure'],valueField:'value',
    wide:{keys:['study'],valueFields:['resistant','tested'],measureKey:'measure'},
    data:{kind:'data-table',keys:['study','measure'],valueField:'value',rowCount:4,missingValueCount:0,
      rows:[{key:{study:'A',measure:'resistant'},value:5},{key:{study:'A',measure:'tested'},value:40},
        {key:{study:'B',measure:'resistant'},value:150},{key:{study:'B',measure:'tested'},value:1000}]}}};
  const rate={id:'r',type:'rate',x:300,y:20,params:{label:'Resistance',source:'table',tableForm:'long',measureKey:'measure',
    numeratorField:'resistant',denominatorField:'tested',groupBy:'study',denominatorUnit:'people',rateKind:'proportion',
    multiplier:100,minimumDenominator:0,numeratorPeriod:'2019',denominatorVintage:'2019',interval:true}};
  const chart={id:'c',type:'chart_output',x:600,y:20,params:{label:'Resistance by study',renderer:'vega-lite',level:{at:'value',value:20,label:'Threshold',markPast:true}}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Interval',nodes:[table,rate,chart],
    edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'r',to:'c',port:'records'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await runOpened(page);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="c"]').click();
  const said=page.locator('#inspector-content .standard-sentence');
  await expect(said).toContainText('a dashed line at 20');
  await expect(said).not.toContainText('bars above it coloured');
});
