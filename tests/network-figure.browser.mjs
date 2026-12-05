import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
test.use({serviceWorkers:'block'});

/** NETWORK, ON HAGELLOCH (experiment 241): the 188 children as nodes and the 184 recorded infections as links, drawn by
 *  Cytoscape with each child where Shape as a network placed it; the list beside it reaches a child by keyboard and says
 *  whom it is linked to; the tables download as CSV and GraphML. */
test('Hagelloch\'s infections drawn as a network, a child chosen from the list, and the network downloaded',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=hagelloch-chains');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Who infected whom, as a network'}).click();
  await expect(page.locator('#result-metrics')).toContainText('188 nodes');
  await expect(page.locator('#result-metrics')).toContainText('184 links');
  await expect(page.locator('#network-canvas canvas').first()).toBeVisible({timeout:30_000});
  const list=page.locator('#network-list [data-network-node]');
  await expect(list).toHaveCount(188);
  // Most linked first: the child who infected most heads the list. Chosen by keyboard.
  await list.first().focus();await page.keyboard.press('Enter');
  await expect(list.first()).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#network-selected')).toContainText('linked to');
  await page.locator('#network-find').fill('zzz-no-such-child');
  await expect(page.locator('#network-list li:visible')).toHaveCount(0);
  const graphml=page.waitForEvent('download');
  await page.locator('[data-network-download="graphml"]').click();
  const file=await graphml;
  expect(file.suggestedFilename()).toBe('network.graphml');
  const text=await (await file.createReadStream()).toArray().then(c=>Buffer.concat(c).toString('utf8'));
  expect((text.match(/<node /g)??[]).length).toBe(188);
  expect((text.match(/<edge /g)??[]).length).toBe(184);
  expect(text).toContain('edgedefault="directed"');
  expect(errors).toEqual([]);
});
