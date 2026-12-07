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
  // The preview is the figure the Notes show, drawn from the step's Vega specification: a dot for each child.
  const preview=dialog.locator('#network-config-preview');
  await expect(preview.locator('g.mark-symbol.dots > path')).toHaveCount(188,{timeout:30_000});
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

/** DRAWN AS AN ADJACENCY MATRIX (2026-12-07, the network as a Vega specification): chosen in Configure…, previewed, kept,
 *  and drawn so in Results beside the list, a cell for each of Hagelloch's 184 infections, its receipt recording the
 *  specification. */
test('Network drawn as an adjacency matrix: previewed, kept and drawn in Results',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=hagelloch-chains');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('.react-flow__node[data-id="network"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#network-config');
  await dialog.locator('input[name="network-form"][value="matrix"]').check();
  await expect(dialog.locator('#network-config-preview g.mark-rect > path')).toHaveCount(184,{timeout:30_000});
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='network').params.form)).toBe('matrix');
  await expect(page.locator('#network-settings-sentence')).toContainText('adjacency matrix');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Who infected whom, as a network'}).click();
  await expect(page.locator('#network-canvas g.mark-rect > path')).toHaveCount(184,{timeout:30_000});
  // The list still names a child's links.
  await page.locator('#network-list [data-network-node]').first().click();
  await expect(page.locator('#network-selected')).toContainText('linked to');
  expect(errors).toEqual([]);
});
