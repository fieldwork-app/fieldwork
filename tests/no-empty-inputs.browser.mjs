import {test,expect} from './fixtures.mjs';

// The Inspector audit of 2026-12-04 (docs/audits/inspector-surface-audit-2026-12-04.md, inspector-8): five steps that take
// no input showed the heading "Inputs" with nothing under it. 186's standard: the section is absent for a step with none.
// Apply ruleset left the list on 2026-12-08 (0.21.0): a new step has its records port, so it takes an input.
for(const type of ['study_area','find_satellite_products','map_image_input','study_design'])
  test(`${type}: no Inputs section where it takes none`,async({page})=>{
    await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
    if(type!=='study_area')await page.locator('#node-library [data-add="point_input"]').click();
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await page.locator('[data-view="workflow"]').click();
    await page.locator('.react-flow__node').last().click();
    const inspector=page.locator('#inspector-content');
    await expect(inspector.locator('[data-standard-section="label"]')).toBeVisible();
    await expect(inspector.locator('[data-standard-section="inputs"]')).toHaveCount(0);
  });
