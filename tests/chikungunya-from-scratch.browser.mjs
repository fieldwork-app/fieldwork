import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {performManual} from './manual-runner.mjs';

/** CHIKUNGUNYA IN BRAZIL, FROM AN EMPTY CANVAS, by performing the example's own manual (R5 of the worked-example audit):
 *  the worked example with dates written in a declared form (fepi-1, 0.237). 18,795 SINAN notifications as SINAN
 *  exported them, the date of onset written 2016-02-09 in 16,447 rows and 09/02/2016 in 2,348. Declared day/month/year
 *  in Describe columns, every one is read; Cases by period counts them in weeks starting Sunday, and Query tables sets
 *  each week beside SINAN's own week of onset (SEM_PRI). The file is chosen from the checkout beside this one.
 *  CHIKUNGUNYA_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-2016-brazil-chikungunya/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const PINNED=new URL('fieldwork-project.json.gz',REPO);
const skip=existsSync(MANUAL)?false:'example-2016-brazil-chikungunya is not checked out beside this repository.';

test('chikungunya in Brazil, built by following the manual',async({page})=>{test.skip(!!skip,skip);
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
    await page.screenshot({path:`test-results/chikungunya-${index+1}.png`});
    made.push(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))));
  }
  // THE FORM IS DECLARED, and the file is not changed: the step holds the cells as SINAN wrote them.
  const table=made[0].nodes.find(n=>n.type==='table_input').params;
  expect(table.columns.DT_SIN_PRI.dateForm).toBe('day/month/year');
  // THE FIGURES, as Python's calendar gives them for the same rows outside Fieldwork: every one of SINAN's 290 weeks of
  // onset has the same number of cases in Fieldwork's count, and Fieldwork has no week SINAN does not. Week 7 of
  // 2016, the largest, starts on Sunday 14 February and holds 849.
  const tab=async title=>{await page.locator('[data-view="results"]').click();await page.getByRole('tab',{name:new RegExp(`${title}$`)}).click();return page.locator('main').first();};
  const weekly=await tab('Cases by week of onset');
  // 1,949 weeks, 1983 to 2020, so the week is found as a reader would find it, by filtering the rows.
  await page.locator('#result-search').fill('2016SunW7');
  await expect(weekly.getByRole('row').filter({hasText:'2016SunW7'}).first()).toHaveText(/2016-02-14\s*2016SunW7\s*849/);
  const compared=await tab('Fieldwork’s weeks against SINAN’s');
  const rows=compared.getByRole('row').filter({hasText:/weeks? only|number of cases/});
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveText(/^\s*The same number of cases\s*290\s*$/);
  await page.screenshot({path:'test-results/chikungunya-figures.png',fullPage:true});
  if(process.env.CHIKUNGUNYA_EXPORT){
    await page.locator('#storage-status').click();
    const download=page.waitForEvent('download');
    await page.locator('.project-view-block').first().locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.CHIKUNGUNYA_EXPORT);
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
