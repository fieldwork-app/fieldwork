import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {performManual} from './manual-runner.mjs';

/** ENDOMETRIAL CANCER IN LOS ANGELES, 1976, FROM AN EMPTY CANVAS, by performing the example's own manual (R5 of the
 *  worked-example audit). The first workflow: the 63 matched pairs with their data dictionary, the design declared, the
 *  matched two-by-two, and the table it makes. The second (item 28, 0.237): the whole study of one case and four
 *  controls, its matched two-by-two over the sets, and conditional logistic regression, unadjusted and adjusted. The
 *  files are chosen from the checkout beside this one, as a person chooses them after downloading the repository.
 *  ENDOMETRIAL_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-1976-los-angeles-endometrial/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const skip=existsSync(MANUAL)?false:'example-1976-los-angeles-endometrial is not checked out beside this repository.';

test('endometrial cancer in Los Angeles, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(300_000);
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  // WHAT THE MANUAL BUILT IS WHAT THE EXAMPLE PINS, workflow by workflow and setting for setting: the point of a
  // rebuild is that every parameter the published project carries was reachable from its own panel. What the file read
  // leaves behind is not a setting -- the rows themselves, the digests they are stored under, and the column
  // descriptions the dictionary proposes. Each workflow is read as the manual leaves it, the current one. The payloads
  // are app.ts's PAYLOAD_PARAMS: stored by digest on the device, written out in full only in an export.
  const carried=['data','dataRef','sourceTable','sourceRef','geometry','areaRef','revisions','search','searchRef','dictionary',
    'dictionaryRef','appraisal','appraisalRef','columns','provenance'];
  const settings=params=>Object.fromEntries(Object.entries(params).filter(([k])=>!carried.includes(k)));
  const pinned=JSON.parse(gunzipSync(readFileSync(new URL('fieldwork-project.json.gz',REPO))).toString());
  const made=[];
  for(const [index,workflow] of manual.workflows.entries()){
    await performManual(page,workflow,{repo:REPO});
    await page.screenshot({path:`test-results/endometrial-${index+1}.png`});
    made.push(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))));
  }
  // THE 1:4 FIGURES (item 28): each statistic as statsmodels gives it for the same 315 rows (lab check 92 holds the
  // computation; these hold the example). Mantel-Haenszel over the 63 sets with the Robins-Breslow-Greenland interval;
  // conditional logistic regression with likelihood-ratio intervals, unadjusted and adjusted for gall bladder disease.
  const tab=async title=>{await page.locator('[data-view="results"]').click();await page.getByRole('tab',{name:new RegExp(`${title}$`)}).click();return page.locator('main').first();};
  const row=(table,name)=>table.getByRole('row').filter({has:page.getByRole('rowheader',{name})}).first();
  await expect(row(await tab('Oestrogen use in the matched sets'),'odds ratio, matched sets')).toContainText('8.46');
  await expect(row(await tab('Oestrogen use in the matched sets'),'odds ratio, matched sets')).toContainText('3.41 to 20.99');
  for(const [title,text] of [['Conditional logistic regression, unadjusted',['odds ratio 7.955 (95% 3.711 to 19.8) for est: Yes','63 matched sets']],
    ['Conditional logistic regression, adjusted for gall',['odds ratio 8.288 (95% 3.728 to 21.4) for est: Yes','63 matched sets']]]){
    const shown=await tab(title);
    for(const t of text)await expect(shown,title).toContainText(t);
  }
  await page.screenshot({path:'test-results/endometrial-1-to-4.png',fullPage:true});
  if(process.env.ENDOMETRIAL_EXPORT){
    await page.locator('#storage-status').click();
    const download=page.waitForEvent('download');
    await page.locator('.project-view-block').filter({hasText:'Endometrial cancer, Los Angeles'}).first().locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.ENDOMETRIAL_EXPORT);
  }
  expect(pinned.workflows.map(w=>w.document.name),'the pinned project holds the manual\'s workflows').toEqual(manual.workflows.map(w=>w.name));
  for(const [index,{document}] of pinned.workflows.entries()){
    const types=[...new Set(document.nodes.map(n=>n.type))];
    for(const type of types){
      const want=document.nodes.filter(n=>n.type===type),built=made[index].nodes.filter(n=>n.type===type);
      expect(built.length,`workflow ${index+1}: as many ${type} as the example pins`).toBe(want.length);
      expect(built.map(n=>settings(n.params)),`workflow ${index+1}: the ${type} the manual built`).toEqual(want.map(n=>settings(n.params)));
    }
    expect(made[index].edges.map(e=>e.port).sort()).toEqual(document.edges.map(e=>e.port).sort());
  }

  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Endometrial cancer, Los Angeles'}).first();
  await expect(block).toContainText(`${manual.workflows.length} workflow`);
});
