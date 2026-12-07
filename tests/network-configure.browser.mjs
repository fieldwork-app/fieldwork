import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
test.use({serviceWorkers:'block'});

/** NETWORK'S CONFIGURE… (the practitioner, 2026-12-07: "Build the configure dialog for network"). Where its note goes in
 *  the write-up is chosen there, with the still picture the Notes and a gallery show as its preview. Before, a network's
 *  note always went in Results. On Hagelloch's infections, 188 children and 184 links. */
test('Network\'s note is filed where Configure… puts it, the picture previewed first',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=hagelloch-chains');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('.react-flow__node[data-id="network"]').click();
  await expect(page.locator('#network-settings-sentence')).toContainText('under Results');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#network-config');
  await expect(dialog.locator('svg.network-still')).toBeVisible({timeout:30_000});
  await expect(dialog.locator('svg.network-still circle')).toHaveCount(188);
  await dialog.locator('#output-section').selectOption('Discussion');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const section=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='network').params.section);
  expect(section).toBe('Discussion');
  await expect(page.locator('#network-settings-sentence')).toContainText('under Discussion');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('[data-view="notes"]').click();
  const note=page.locator('#notes-view article[data-note$="network:description"]').first();
  await expect(note).toBeAttached({timeout:30_000});
  const filed=await note.getAttribute('data-section');
  expect(filed).toBe('Discussion');
  expect(errors).toEqual([]);
});
