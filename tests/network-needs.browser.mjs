import {test,expect} from './fixtures.mjs';

/** WHAT NEEDS A CONNECTION is said beside the run state (the practitioner, 2026-12-20: "If the data for the workflow are
 *  fetched already then no need for network. If workflow needs online basemap then network required"). The rule is
 *  tests/network-needs.test.mjs; this holds the toolbar to it: hidden with nothing online, shown for a map on an online
 *  basemap, and pressed, the step and why. */
test('the toolbar says a workflow needs a connection only when something in it does',async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  const need=page.locator('#workflow-network');
  await page.locator('#node-library [data-add="point_input"]').click();
  await expect(need).toBeHidden();
  await page.locator('#node-library [data-add="map_output"]').click();
  await expect(need).toBeVisible();
  await expect(need).toHaveText('Needs a connection');
  const size=await need.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(14);
  await need.click();
  await expect(page.locator('#toast')).toContainText('its basemap, ');
});
