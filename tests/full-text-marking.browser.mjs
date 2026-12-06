import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A PAPER'S FULL TEXT, READ AND MARKED IN APPRAISE WORKS (experiment 240). Europe PMC is stubbed with a made-up article,
 *  so no paper's text is in this repository: the text is read on asking, drawn by section with its licence, a passage
 *  selected in one paragraph is kept with who and when, a note is written from it, and after Apply and reopening the
 *  passage is still there and found again in the text. A 503 first is said as unavailable now, and tried again. */
const PASS='marking-test-passphrase',at='2026-12-02T10:00:00.000Z';
const works=[{key:'10.9/made-up',doi:'10.9/made-up',title:'A made-up review of field epidemiology training',year:2024,authors:'Ann',
  ids:{pmcid:'PMC0000001'},foundIn:['openalex'],openAccess:true,authorships:[{name:'Ann'}]}];
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:at,endedAt:at,by:{name:'Test Practitioner'},
  sources:[{source:'openalex',request:'r',startedAt:at,endedAt:at,outcome:'answered',received:1,reported:1}],works};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Marking',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',
    data:{kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]}}},
  {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},
  {id:'appraise',type:'appraise_works',x:600,y:20,params:{label:'Appraise works'}},
  {id:'out',type:'table_output',x:900,y:20,params:{label:'Works'}}],
  edges:[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},{id:'c',from:'appraise',to:'out',port:'table'}]};
const JATS=`<?xml version="1.0"?><article xmlns:xlink="http://www.w3.org/1999/xlink" article-type="review-article"><front><article-meta>
<title-group><article-title>A made-up review of field epidemiology training</article-title></title-group>
<permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"><license-p>Made up for a test, CC BY.</license-p></license></permissions>
<abstract><p>Training programmes were reviewed.</p></abstract></article-meta></front>
<body><sec><title>Introduction</title><p>Field epidemiology training began in 1951.</p></sec>
<sec><title>Results</title><p>Programmes in 12 countries trained 400 residents, most in outbreak response.</p>
<sec><title>Africa</title><p>Nine programmes were in Africa.</p><table-wrap><label>Table 1</label><caption><title>Programmes.</title></caption><table><tr><th>Region</th><th>Programmes</th></tr><tr><td>Africa</td><td>9</td></tr></table></table-wrap></sec></sec></body></article>`;

test.use({serviceWorkers:'block'});
test('a paper\'s full text is read on asking, a passage kept with who and when, and a note written from it',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  let calls=0;
  await page.route('https://www.ebi.ac.uk/europepmc/webservices/rest/**',route=>{calls++;
    return calls===1?route.fulfill({status:503,body:'busy'}):route.fulfill({status:200,contentType:'application/xml',body:JATS,headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'marking.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="appraise"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#appraise-config');
  await expect(dialog).toBeVisible();
  // NOTHING IS FETCHED UNTIL ASKED.
  await expect(dialog.locator('[data-appraise-read]')).toHaveText('Read the full text from Europe PMC');
  expect(calls).toBe(0);
  await dialog.locator('#appraise-open-identity').click();
  const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-name').fill('Test Practitioner');
  await identity.locator('#identity-new-passphrase').fill(PASS);await identity.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');
  await identity.locator('#identity-create').click();await saving;
  await identity.locator('#identity-close').click();
  // UNAVAILABLE NOW IS NOT "NO FULL TEXT", and is tried again.
  await dialog.locator('[data-appraise-read]').click();
  await expect(dialog.locator('[data-appraise-full-text-said]')).toContainText('could not be reached just now');
  await dialog.locator('[data-appraise-read]').click();
  await expect(dialog.locator('[data-appraise-licence]')).toContainText('PMC0000001 · CC BY 4.0');
  await expect(dialog.locator('.appraise-section summary')).toHaveText(['Abstract','Introduction','Results','Results: Africa','Table 1. Programmes.']);
  // A TABLE'S CELLS ARE DRAWN AS ROWS (0.217).
  await expect(dialog.locator('[data-full-text-table] tr')).toHaveCount(2);
  await expect(dialog.locator('[data-full-text-table] th').first()).toHaveText('Region');
  // A PASSAGE SELECTED IN ONE PARAGRAPH, kept.
  const keep=dialog.locator('[data-appraise-keep]');
  await expect(keep).toBeDisabled();
  await dialog.locator('.appraise-section').nth(2).locator('summary').click();
  await page.evaluate(()=>{const p=document.querySelector('[data-full-text-section="2"][data-full-text-paragraph="0"]');
    const t=p.firstChild,start=t.textContent.indexOf('trained 400 residents'),r=document.createRange();
    r.setStart(t,start);r.setEnd(t,start+'trained 400 residents'.length);const s=getSelection();s.removeAllRanges();s.addRange(r);});
  await expect(keep).toBeEnabled();
  await keep.click();
  const kept=dialog.locator('[data-mark="mark-1"]');
  await expect(kept.locator('blockquote')).toHaveText('“trained 400 residents”');
  await expect(kept.locator('figcaption')).toContainText('Results · kept by Test Practitioner');
  await expect(kept.locator('figcaption')).toContainText('found again in this copy');
  await expect(dialog.locator('mark[data-kept="mark-1"]')).toHaveText('trained 400 residents');
  // THE PERSON'S OWN NOTE FROM IT.
  await kept.locator('textarea').fill('About 33 residents a country.');
  await kept.locator('[data-keep-mark-note]').click();
  await expect(dialog.locator('[data-mark="mark-1"]')).toContainText('Last kept by Test Practitioner');
  await page.locator('#appraise-config .config-apply, #appraise-config button:has-text("Apply")').first().click();
  // KEPT ON THE STEP, and back on reopening, the text not held.
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')??'null'));
  await page.locator('#inspector-content #configure-step').click();
  await expect(dialog.locator('[data-mark="mark-1"] blockquote')).toHaveText('“trained 400 residents”');
  await expect(dialog.locator('[data-mark="mark-1"] textarea')).toHaveValue('About 33 residents a country.');
  await expect(dialog.locator('[data-appraise-read]')).toBeVisible();
  void params;
  expect(errors).toEqual([]);
});
