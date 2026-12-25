import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {performManual} from './manual-runner.mjs';

/** LEPTOSPIROSIS IN SRI LANKA, 2016 TO 2019, FROM AN EMPTY CANVAS, by performing the example's own manual (R5 of the
 *  worked-example audit). 1,734 febrile patients, one row each, their tests side by side: qPCR on five specimens,
 *  culture, and MAT titres on an acute and a follow-up sample for 38 serovars. Query tables applies the study's
 *  definition of a confirmed case across those columns (fepi-6, the wide shape of the specimen rollup), counts it
 *  against the study's own final diagnosis, and counts the cases by the first test that confirms them. The files are
 *  chosen from the checkout beside this one. LEPTOSPIROSIS_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-2016-sri-lanka-leptospirosis/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const PINNED=new URL('fieldwork-project.json.gz',REPO);
const skip=existsSync(MANUAL)?false:'example-2016-sri-lanka-leptospirosis is not checked out beside this repository.';

test('leptospirosis in Sri Lanka, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(300_000);
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  // The payloads are app.ts's PAYLOAD_PARAMS, with what a file read leaves behind: not settings.
  const carried=['data','dataRef','sourceTable','sourceRef','geometry','areaRef','revisions','search','searchRef','dictionary',
    'dictionaryRef','appraisal','appraisalRef','columns','provenance'];
  const settings=params=>Object.fromEntries(Object.entries(params).filter(([k])=>!carried.includes(k)));
  const made=[];
  for(const [index,workflow] of manual.workflows.entries()){
    await performManual(page,workflow,{repo:REPO});
    await page.screenshot({path:`test-results/leptospirosis-${index+1}.png`});
    made.push(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))));
  }
  // THE FIGURES, as SQLite gives them for the same rows outside Fieldwork: the definition confirms 586 of the study's
  // 591 confirmed cases and 3 of its 1,143 not detected; whole-blood qPCR confirms 322 first, as the paper reports.
  const tab=async title=>{await page.locator('[data-view="results"]').click();await page.getByRole('tab',{name:new RegExp(`${title}$`)}).click();return page.locator('main').first();};
  const row=(table,name)=>table.getByRole('row').filter({has:page.getByRole('rowheader',{name,exact:true})}).first();
  // A cross-tab: the study's final diagnosis down, the definition across (Confirmed, Not confirmed), and
  // the row's total: the study's 591 confirmed and 1,143 not detected.
  const agreement=await tab('The definition against the study’s diagnosis');
  await expect(row(agreement,'Confirmed'),'the study\'s confirmed cases').toHaveText(/^\s*Confirmed\s*586\s*5\s*591\s*$/);
  await expect(row(agreement,'Not detected'),'the study\'s not detected').toHaveText(/^\s*Not detected\s*3\s*1,140\s*1,143\s*$/);
  const first=await tab('The test that confirms each case first');
  await expect(first.getByRole('row').filter({hasText:/^\s*qPCR, whole blood\s*\d/})).toHaveText(/^\s*qPCR, whole blood\s*322\s*$/);
  await page.screenshot({path:'test-results/leptospirosis-figures.png',fullPage:true});
  if(process.env.LEPTOSPIROSIS_EXPORT){
    await page.locator('#storage-status').click();
    const download=page.waitForEvent('download');
    await page.locator('.project-view-block').first().locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.LEPTOSPIROSIS_EXPORT);
  }
  if(!existsSync(PINNED))return;
  const pinned=JSON.parse(gunzipSync(readFileSync(PINNED)).toString());
  expect(pinned.workflows.map(w=>w.document.name),'the pinned project holds the manual\'s workflows').toEqual(manual.workflows.map(w=>w.name));
  for(const [index,{document}] of pinned.workflows.entries()){
    for(const type of [...new Set(document.nodes.map(n=>n.type))]){
      const want=document.nodes.filter(n=>n.type===type),built=made[index].nodes.filter(n=>n.type===type);
      expect(built.length,`workflow ${index+1}: as many ${type} as the example pins`).toBe(want.length);
      expect(built.map(n=>settings(n.params)),`workflow ${index+1}: the ${type} the manual built`).toEqual(want.map(n=>settings(n.params)));
    }
    expect(made[index].edges.map(e=>e.port).sort()).toEqual(document.edges.map(e=>e.port).sort());
  }
});
