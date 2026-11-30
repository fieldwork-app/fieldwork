import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE PICKERS OFFER THE FILE'S COLUMNS, GROUP A (docs/audits/melted-counts-audit.md, decided 2026-11-29): a step reading
 *  a wide file never offers the melt's own key, "measure", as a column of the file. The check is exact: no option and no
 *  checkbox whose value is the measure key, not a search of the dialog's words. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const wide={id:'t',type:'table_input',x:20,y:200,params:{label:'Counties',keys:['county','measure'],valueField:'value',
  wide:{keys:['county'],valueFields:['total','male','female'],measureKey:'measure'},
  data:{kind:'data-table',keys:['county','measure'],valueField:'value',rowCount:6,missingValueCount:0,
    rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})]}}};
const steps=[['vocab','map_terms_to_vocabulary','records'],['chains','transmission_chains','records'],['tbt','two_by_two','records'],
  ['dedup','deduplicate_points','records'],['detect','detect_unusual_counts','records']];
const SETTINGS={map_terms_to_vocabulary:{column:'county',decisions:{}},detect_unusual_counts:{timeField:'county',method:'ears-c1'},
  deduplicate_points:{format:'table',nameField:'county',nameMatch:'exact',fuzzyThreshold:0.85,blockDistanceM:500,nearDistanceM:50,
    matchThreshold:0.8,reviewThreshold:0.6,decisions:[]}};
test('no step offers the melt\'s measure key as a column of a wide file',async({page})=>{
  const errors=collectPageErrors(page);
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Pickers',nodes:[wide,
    ...steps.map(([id,type],i)=>({id,type,x:380+(i%2)*280,y:20+Math.floor(i/2)*130,params:{label:type,...SETTINGS[type]}}))],
    edges:steps.map(([id,,port])=>({id:`e-${id}`,from:'t',to:id,port}))};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'p.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="vocab"]')).toBeVisible();
  await page.locator('#run-button').click();
  await page.waitForTimeout(1500);
  for(const [id,type] of steps){
    await page.locator(`.react-flow__node[data-id="${id}"]`).click();
    await page.locator('#inspector-content #configure-step').click();
    const dialog=page.locator('dialog[open]').last();
    await expect(dialog,`${type} opens Configure`).toBeVisible();
    if(type==='deduplicate_points'&&await dialog.locator('#dedup-format').count())await dialog.locator('#dedup-format').selectOption('table');
    await expect(dialog.locator('option[value="measure"], input[value="measure"]'),`${type} offers no "measure"`).toHaveCount(0);
    await expect(dialog.locator('option[value="county"], input[value="county"]').first(),`${type} offers the file's own county`).toBeAttached();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
