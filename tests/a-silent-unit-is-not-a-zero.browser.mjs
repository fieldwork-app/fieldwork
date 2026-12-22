import {test,expect} from './fixtures.mjs';

// REPORTING COMPLETENESS IN CASES BY PERIOD'S DIALOG (fepi-4, 0.236): the reporting unit chosen, the register's column
// offered from the connected register, the preview saying which weeks fall below the target and who was silent, kept on
// Apply, and said in the step's sentence.
test('Cases by period counts reporting completeness against a connected register, previewed and applied',async({page})=>{
  const counts=[['2026-01-05','A',10],['2026-01-05','B',20],['2026-01-05','C',0],['2026-01-12','A',10]];
  const weekly={id:'t',type:'table_input',x:20,y:20,params:{label:'Weekly counts',keys:['week','facility'],valueField:'cases',
    data:{kind:'data-table',keys:['week','facility'],valueField:'cases',rowCount:counts.length,missingValueCount:0,
      rows:counts.map(([week,facility,value])=>({key:{week,facility},value}))}}};
  const register={id:'reg',type:'table_input',x:20,y:260,params:{label:'Register',keys:['facility'],valueField:'district',
    data:{kind:'data-table',keys:['facility'],valueField:'district',rowCount:4,missingValueCount:0,
      rows:['A','B','C','D'].map(facility=>({key:{facility},value:'North'}))}}};
  const series={id:'s',type:'case_series',x:380,y:20,params:{label:'Cases by week',source:'table',dateField:'week',dateKind:'report',period:'week'}};
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Completeness',nodes:[weekly,register,series],
    edges:[{id:'e',from:'t',to:'s',port:'cases'},{id:'f',from:'reg',to:'s',port:'register'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#series-config');
  await dialog.locator('#series-unit').selectOption('facility');
  await dialog.locator('#series-register').selectOption('facility');
  const said=dialog.locator('[data-series-completeness]');
  await expect(said).toContainText('from 25% to 75% of 4 units the register lists in facility');
  await expect(said).toContainText('Week beginning 2026-01-12 25% (silent: B, C, D)');
  await dialog.locator('#series-target').fill('20');await dialog.locator('#series-target').dispatchEvent('change');
  await expect(said).toContainText('Every week meets the 20% target');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='s').params);
  expect(params).toMatchObject({unitField:'facility',registerColumn:'facility',completenessTarget:20});
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('with the reporting completeness of each week by facility against the register\'s facility (target 20%)');
});
