/** DESCRIBE SOURCE, AND THE RULESET THAT CHECKS IT (experiment 115's P2, finished 2026-12-13).
 *
 *  Published projection extract 1.1.0 declares what the table's source must say. Run on a table that says nothing, the
 *  step is flagged Not declared and its rows still come out; the Inspector shows the citation note and what the source
 *  must say. Describe source on Tabular data states the DOI and the licence, and the next run raises nothing. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const ar6=['site_id','scenario','basis','family','year','quantile'];
const row=(site,family,v)=>({key:{site_id:site,scenario:'ssp245',basis:'medium',family,year:'2100',quantile:'0.5'},value:v});
const t={kind:'data-table',keys:ar6,valueField:'value_mm',unit:'millimetre',rows:[row('145','with_vlm',650),row('145','without_vlm',590)],rowCount:2,missingValueCount:0};
const pin={id:'urn:fieldwork:ruleset:extract-contract',version:'1.1.0',title:'Published projection extract',inputs:[['projections','table']],output:'table'};
const w={schema:'fieldwork/workflow/1',name:'AR6',exampleId:'blank',outputId:'shown',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Projections',keys:ar6,valueField:'value_mm',data:t}},
  {id:'r',type:'apply_ruleset',x:320,y:40,params:{label:'What the projections are',parameters:{},ruleset:pin}},
  {id:'shown',type:'table_output',x:600,y:40,params:{label:'Shown',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'shown',port:'table'}]};

test('a table that says nothing of its source is flagged and still runs; Describe source clears it',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  const inspector=page.locator('#inspector');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(inspector.locator('[data-citation-note]')).toContainText('doi:10.5281/zenodo.5914709');
  await expect(inspector.locator('[data-source-required]')).toContainText('The dataset (doi:10.5281/zenodo.5914709); Licence (CC-BY-4.0)');
  await expect(inspector).toContainText('2 undeclared');

  await page.locator('.react-flow__node[data-id="t"]').click();
  await expect(inspector.locator('[data-table-source]')).toHaveText('Where it came from: not stated.');
  await inspector.locator('#describe-source').click();
  const dialog=page.locator('#source-dialog');
  await dialog.locator('#source-source').fill('IPCC AR6 Sea Level Projections');
  await dialog.locator('#source-address').fill('doi:10.5281/zenodo.5914709');
  await dialog.locator('#source-licence').fill('CC-BY-4.0');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await expect(inspector.locator('[data-table-source]'))
    .toHaveText('Where it came from: IPCC AR6 Sea Level Projections, doi:10.5281/zenodo.5914709; licence CC-BY-4.0.');
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='t').params.provenance);
  expect(kept).toEqual({licence:'CC-BY-4.0',source:'IPCC AR6 Sea Level Projections',url:'https://doi.org/10.5281/zenodo.5914709'});

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(inspector.locator('[data-citation-note]')).toBeVisible();
  await expect(inspector).not.toContainText('undeclared');
  expect(errors).toEqual([]);
});
