import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

// The Inspector audit of 2026-12-04 (docs/audits/inspector-surface-audit-2026-12-04.md, inspector-3), and the
// practitioner's choice the same day: one Configure… on Study area. Its panel held Configure countries…, a text box for
// what its units are called, and Select area on map. Configure… opens the map where the area is chosen, and that dialog
// holds the countries and the units' name; nothing reaches the step until Apply.
const workflow={schema:'fieldwork/workflow/1',name:'Gaborone',
  nodes:[{id:'area',type:'study_area',x:20,y:20,params:{label:'Gaborone',source:'drawn',selectionMode:'bbox',
    geometry:{type:'Polygon',coordinates:[[[25.85,-24.75],[26.05,-24.75],[26.05,-24.55],[25.85,-24.55],[25.85,-24.75]]]}}}],
  edges:[]};
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='area').params);

test('Study area: one Configure…, whose dialog holds the countries and what the units are called',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="area"]').click({timeout:45000});
  const settings=page.locator('#inspector-content [data-standard-section="settings"]');
  await expect(settings.locator('button, input, select')).toHaveCount(1);
  await expect(settings.locator('#configure-step')).toHaveText('Configure…');
  await expect(settings).toContainText('Countries not stated.');

  await settings.locator('#configure-step').click();
  const dialog=page.locator('#area-dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#area-country-add').selectOption('BWA');
  await expect(dialog.locator('#area-countries-list')).toContainText('Botswana (BWA)');
  await dialog.locator('#area-unit-name').fill('districts');
  expect((await saved(page)).countries).toBeUndefined();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  await expect.poll(async()=>(await saved(page)).countries).toEqual(['BWA']);
  expect((await saved(page)).unitName).toBe('districts');
  await expect(settings).toContainText('Countries: Botswana (BWA).');

  // Cancel keeps what the step held.
  await settings.locator('#configure-step').click();
  await dialog.locator('[data-remove-country="BWA"]').click();
  await dialog.locator('#config-cancel').click();
  await expect(dialog).toBeHidden();
  expect((await saved(page)).countries).toEqual(['BWA']);
  expect(errors).toEqual([]);
});
