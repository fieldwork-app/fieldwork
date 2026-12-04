import {test,expect} from './fixtures.mjs';

// The Inspector audit of 2026-12-04 (docs/audits/inspector-surface-audit-2026-12-04.md, inspector-6). Map and Point table
// keep their own input lists: one per connected layer, and one to add another (the practitioner, 2026-10-15). The shared
// lists were appended under them anyway, one per unconnected port and outside every section: 8 on Map, 3 on Point table.
for(const type of ['map_output','table_output'])test(`${type}: its own input lists only, inside Inputs`,async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator(`#node-library [data-add="${type}"]`).click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node').last().click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector.locator('[data-standard-section="inputs"]')).toBeVisible();
  const outside=await inspector.evaluate(root=>[...root.querySelectorAll('select')].filter(s=>!s.closest('[data-standard-section]')).map(s=>s.id));
  expect(outside).toEqual([]);
  if(type==='map_output')await expect(inspector.locator('[data-standard-section="inputs"] [data-manage-layers]')).toHaveCount(1);
});
