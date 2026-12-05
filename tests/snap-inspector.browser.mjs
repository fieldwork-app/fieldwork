import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';

// SNAP TO STREET NETWORK ON THE STANDARD INSPECTOR (2026-12-05), moved when it began joining the network's largest part,
// as OSMnx does: one sentence, Configure…, a Preview from the step's own function, and the run's counts in Result.
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(x=>x.type==='snap_to_network').params);

test('the snap step is configured in its dialog, and says it joins the largest part',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});

  await page.locator('#node-library [data-add="snap_to_network"]').click();
  await page.locator('[data-view="workflow"]').click();
  const node=page.locator('.react-flow__node').filter({hasText:'Snap sites to the network'}).first();
  await expect(node).toBeVisible({timeout:20000});
  await node.click();

  const inspector=page.locator('#inspector-content');
  await expect(inspector.locator('[data-standard-section="settings"] .standard-sentence'))
    .toContainText("Each site moved to the nearest junction on the street network's largest connected part, measured in UTM zone 30N; a site further than 150 m from it is marked");
  await expect(inspector.locator('[data-standard-section="result"]')).toContainText('Not run yet');

  await inspector.locator('#configure-step').click();
  const dialog=page.locator('#snap-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Connect the sites and a street network');
  // A limit outside 0 to 1,000 m holds Apply, and says why.
  await dialog.locator('#snap-maxSnapM').fill('5000');await dialog.locator('#snap-maxSnapM').dispatchEvent('change');
  await expect(dialog).toContainText('Use a snap limit from 0 to 1,000 metres.');
  await expect(dialog.locator('#config-apply')).toBeDisabled();
  await dialog.locator('#snap-maxSnapM').fill('80');await dialog.locator('#snap-maxSnapM').dispatchEvent('change');
  await dialog.locator('#config-apply').click();
  await expect.poll(async()=>(await saved(page)).maxSnapM).toBe(80);
  await expect(inspector.locator('.standard-sentence')).toContainText('further than 80 m');
  expect(errors).toEqual([]);
});
