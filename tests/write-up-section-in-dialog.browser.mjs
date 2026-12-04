import {test,expect} from './fixtures.mjs';

// The Inspector audit of 2026-12-04 (docs/audits/inspector-surface-audit-2026-12-04.md, inspector-7): where a figure goes in
// the write-up was chosen in the Name section on Chart and Point table. It is a setting, and Map already sets it in its
// Configure… dialog; Chart and Point table do the same, and nothing changes until Apply.
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
for(const [type,dialogId] of [['chart_output','chart-config'],['table_output','table-config']])
  test(`${type}: the write-up section is chosen in Configure…`,async({page})=>{
    await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
    await page.locator('#node-library [data-add="point_input"]').click();
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await page.locator('[data-view="workflow"]').click();
    await page.locator('.react-flow__node').last().click();
    const inspector=page.locator('#inspector-content');
    await expect(inspector.locator('#output-section')).toHaveCount(0);
    await inspector.locator('#configure-step').click();
    const dialog=page.locator(`#${dialogId}`);
    await dialog.locator('#output-section').selectOption('Discussion');
    expect((await saved(page)).nodes.find(n=>n.type===type).params.section).toBeUndefined();
    await dialog.locator('#config-apply').click();
    await expect(dialog).toBeHidden();
    await expect.poll(async()=>(await saved(page)).nodes.find(n=>n.type===type).params.section).toBe('Discussion');
  });
