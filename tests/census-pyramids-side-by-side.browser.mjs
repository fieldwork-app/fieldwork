import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

/** KENYA AND RWANDA, FOUR PYRAMIDS (0.223, the practitioner, 2026-12-09: "compare censuses for both at two points in
 *  time. At the height of the HIV pandemic and the most recent"). The charts example's census workflow, as built: two
 *  census tables appended, the Unknown ages left out, drawn as one pyramid per census on a percent scale. */
const file=new URL('../../example-charts/fieldwork-project.json.gz',import.meta.url);
test.use({serviceWorkers:'block'});
test('the charts example draws Kenya and Rwanda as four pyramids, a percent of each census',async({page})=>{
  test.skip(!existsSync(file),'Needs example-charts beside this repository.');
  test.setTimeout(120_000);
  const bundle=JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  const entry=bundle.workflows.find(w=>(w.document.workflow??w.document).name.startsWith('Population pyramids, side by side'));
  test.skip(!entry,'This copy of example-charts has no census pyramids yet.');
  const workflow=structuredClone(entry.document.workflow??entry.document);
  delete workflow.projectId;delete workflow.workflowKey;
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'pyramids.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Population pyramids, side by side'}).click();
  const marks=page.locator('#vega-chart svg.marks');
  await expect(marks).toBeVisible({timeout:30_000});
  for(const census of ['Kenya 1999','Kenya 2019','Rwanda 1991','Rwanda 2022'])await expect(marks).toContainText(census);
  await expect(marks).toContainText('male ← percent → female');
  await expect(marks).toContainText("Each bar is a percent of its own pyramid's people");
  await expect(marks).not.toContainText('Unknown');
  // 16 bands, two sides, four censuses.
  await expect(page.locator('#vega-chart g.mark-rect.role-mark path')).toHaveCount(128);
  await page.locator('#vega-chart').scrollIntoViewIfNeeded();
  await page.screenshot({path:'test-results/census-pyramids-side-by-side.png'});
  expect(errors).toEqual([]);
});
