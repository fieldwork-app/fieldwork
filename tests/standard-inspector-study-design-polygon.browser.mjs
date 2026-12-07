import {test,expect} from './fixtures.mjs';

// STUDY DESIGN AND POLYGON LAYER ON THE STANDARD INSPECTOR (0.220, the backlog sweep of 2026-12-07): both drew 186's
// sections but were not in STANDARD_INSPECTOR, so a description line and learning links opened the panel and the older
// evidence and version blocks closed it.
for(const type of ['study_design','polygon_input'])
  test(`${type}: 186's sections in order, nothing above them, Learn and record at the foot`,async({page})=>{
    await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
    await page.locator('#node-library [data-add="point_input"]').click();
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await page.locator('[data-view="workflow"]').click();
    await page.locator('.react-flow__node').last().click();
    const inspector=page.locator('#inspector-content');
    const sections=await inspector.locator('[data-standard-section]').evaluateAll(els=>els.map(e=>e.dataset.standardSection));
    expect(sections[0]).toBe('label');
    expect(sections.at(-1)).toBe('learn and record');
    await expect(inspector.locator(':scope > p.description, :scope > .inspector-body > p.description')).toHaveCount(0);
  });
