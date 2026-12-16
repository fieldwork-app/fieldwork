import {test,expect} from './fixtures.mjs';
import {useClassicBars} from './classic-bars.mjs';
import {readFile} from 'node:fs/promises';
import {collectPageErrors} from './page-errors.mjs';

// A 3-DAY EPIDEMIC CURVE (the practitioner, 2026-12-15: "For Epi curve widget can we add a 3-day Epi curve?"): Snow's
// 43 days, 19 August to 30 September 1854, in periods of three days from the first, then of seven.
const fixture=JSON.parse(await readFile(new URL('./fixtures/snow-epidemic-curve-2026-10-09.json',import.meta.url),'utf8'));
const run=async page=>{await page.locator('#run-button').click();await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});};

test('Cases by period counts in periods of several days, how many chosen in its dialog',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'curve.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.locator('.react-flow__node[data-id="series"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#series-config');
  await expect(dialog.locator('#series-days')).toHaveCount(0);
  await dialog.locator('#series-period').selectOption('days');
  await expect(dialog.locator('#series-days')).toHaveValue('3');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.inspector .standard-sentence')).toContainText('Counts cases by 3-day period');
  await run(page);
  await useClassicBars(page,'curve');
  await expect(page.locator('#bars-panel')).toContainText('Cases by 3-day period of date of death');
  // 43 days in threes: 15 periods, the first beginning on the first death's day.
  await expect(page.locator('#bars-panel .bar-column')).toHaveCount(15);
  await expect(page.locator('#bars-panel .bar-column').first()).toContainText('3 days beginning 1854-08-19');
  await expect(page.locator('#bars-panel .bar-column').last()).toContainText('3 days beginning 1854-09-30');

  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="series"]').click();
  await page.locator('#configure-step').click();
  await dialog.locator('#series-days').fill('7');
  await dialog.locator('#series-days').dispatchEvent('change');
  await dialog.locator('#config-apply').click();
  await run(page);
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#bars-panel')).toContainText('Cases by 7-day period of date of death');
  await expect(page.locator('#bars-panel .bar-column')).toHaveCount(7);
  expect(errors).toEqual([]);
});
