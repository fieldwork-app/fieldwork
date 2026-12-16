import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* A GALLERY ON THE NOTES TAB (the practitioner, 2026-12-06, of the charts example: "I did not click draft"; asked where a
 * project writing towards a gallery should show it: "Notes tab"). With Gallery the project's one target, Notes shows the
 * charts two to a row in place of the write-up's sections, and the sections are one switch away. Draft still lays it out
 * to print, and is where a figure's width and whether it is included are set. */
test.use({serviceWorkers:'block'});
const keys=['district'];
const rows=[['Bo',12],['Kenema',7],['Kailahun',4]].map(([district,value])=>({key:{district},value}));
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Cases by district',nodes:[
  {id:'cases',type:'table_input',x:20,y:100,params:{label:'Cases',keys,valueField:'cases',
    data:{kind:'data-table',keys,valueField:'cases',primaryKey:keys,rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'chart',type:'chart_output',x:320,y:100,params:{label:'Cases by district',figure:'bars',keyColumn:'district'}}],
  edges:[{id:'e1',from:'cases',to:'chart',port:'records'}]};

const projectWith=async(page,targets)=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles({name:'cases.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="project"]').click();
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Cases in three districts');
  for(const t of targets)await page.locator(`input[name="project-target-new"][value="${t}"]`).check();
  await page.locator('#project-adopt-current').check();
  await page.locator('#project-create').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
};

/** THE GALLERY IS A TAB (experiment 258's tabs, and the PR #60 review of 2026-12-16). It used to be drawn above the
 *  notes with a switcher of its own, Gallery or Notes. Under Notes in tabs that left two switchers on the page, the
 *  gallery stuck above the Plan and Gallery tabs, and an empty Notes tab. There is one switcher now: the tabs. */
test('with Gallery its one target, the gallery is its tab and the notes are theirs',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await projectWith(page,['gallery']);
  // One switcher: the tabs. Notes, Plan, and a tab for the one target.
  await expect(page.locator('#notes-view [data-notes-show]')).toHaveCount(0);
  await expect(page.locator('#notes-view [data-notes-tab]')).toHaveText(['Notes','Plan','Gallery']);
  // The notes are on the Notes tab, which opens first and is not hidden by anything.
  await expect(page.locator('#notes-view .notes-part').first()).toBeVisible();
  const gallery=page.locator('#notes-view [data-notes-panel="gallery"] .notes-gallery');
  await expect(gallery).toBeHidden();
  await page.locator('#notes-view [data-notes-tab="gallery"]').click();
  await expect(gallery).toBeVisible();
  await expect(gallery.locator('.pub-kicker')).toHaveText('Gallery');
  await expect(gallery.locator('.pub-gallery > .pub-figure')).toHaveCount(1);
  await expect(gallery.locator('.pub-caption')).toContainText('Figure 1.');
  await expect(gallery.locator('[data-pub-layout]'),'set in Draft, not here').toHaveCount(0);
  // A gallery tab shows the figures rather than saying it has no parts to write.
  await expect(page.locator('#notes-view [data-notes-panel="gallery"]')).not.toContainText('no parts to write');
  expect(errors).toEqual([]);
});

test('with a publication as well, each target has its own tab and the notes are the write-up',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await projectWith(page,['publication','gallery']);
  await expect(page.locator('#notes-view [data-notes-show]')).toHaveCount(0);
  await expect(page.locator('#notes-view [data-notes-tab]')).toHaveText(['Notes','Plan','Publication','Gallery']);
  await expect(page.locator('#notes-view .notes-part').first()).toBeVisible();
  await page.locator('#notes-view [data-notes-tab="gallery"]').click();
  await expect(page.locator('#notes-view [data-notes-panel="gallery"] .notes-gallery')).toBeVisible();
  expect(errors).toEqual([]);
});
