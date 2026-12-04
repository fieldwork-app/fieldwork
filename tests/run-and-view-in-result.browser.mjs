import {test,expect} from './fixtures.mjs';

// The Inspector audit of 2026-12-04 (docs/audits/inspector-surface-audit-2026-12-04.md, inspector-5): "Run and view this
// table" sat outside every section, above the widget's own title, on 11 table-making widgets, and inside Result on 3.
// One control, one place: Result, as 186's standard has it.
const tables=['append_rows','appraise_works','appraised_works_table','case_series','detect_unusual_counts',
  'find_literature_for_terms','map_terms_to_vocabulary','rate','regression','transmission_chains','two_by_two',
  'group_table','relate_table','select_rows'];
for(const type of tables)test(`${type}: Run and view this table is in Result`,async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator(`#node-library [data-add="${type}"]`).click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node').last().click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector.locator('#output-run-look')).toHaveCount(1);
  await expect(inspector.locator('[data-standard-section="result"] #output-run-look')).toHaveCount(1);
});
