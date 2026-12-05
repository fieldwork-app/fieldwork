import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import fs from 'node:fs';

/* SAVE THE NETWORK TO THIS DEVICE (0.216). The practitioner, 2026-12-05: "is it possible to save the extract to
 * computer to save time and reuse the extract everytime?" The step's network is saved as a file, and read back into
 * another step with the sources it was read from. */
const network={nodes:[{id:'a',coordinates:[29,3]},{id:'b',coordinates:[29.01,3]},{id:'c',coordinates:[29.01,3.01]}],
  edges:[{from:'a',to:'b',lengthM:1110},{from:'b',to:'c',lengthM:1110}],source:'Overture Maps transportation, read for driving.',
  provenance:{provider:'Overture Maps Foundation',attribution:'© OpenStreetMap contributors, Overture Maps Foundation',
    retrievedAt:'2026-12-05T10:00:00.000Z',travelMode:'driving'}};

test('a network is saved to this device and read back with its sources',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  const panel=page.locator('#inspector-content'),dialog=page.locator('#network-config');
  await page.locator('[data-add="network_input"]').click();
  // Nothing to save yet.
  await expect(panel.locator('#save-network-file')).toHaveCount(0);
  await panel.locator('#configure-step').click();
  await dialog.locator('#network-upload').setInputFiles({name:'read.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(network))});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('3 junctions');
  await dialog.locator('#config-apply').click();await expect(dialog).toBeHidden();

  const [download]=await Promise.all([page.waitForEvent('download'),panel.locator('#save-network-file').click()]);
  expect(download.suggestedFilename()).toMatch(/street-network.*driving.*\.json$/);
  const text=fs.readFileSync(await download.path(),'utf8');
  expect(text.startsWith('{"schema":"fieldwork/network/1"')).toBe(true);

  // Read back into a second step: the same network, and the sources it was read from.
  await page.locator('[data-add="network_input"]').click();
  await expect(panel).toContainText('No network yet.');
  await panel.locator('#configure-step').click();
  await dialog.locator('#network-upload').setInputFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer:Buffer.from(text)});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('3 junctions and 2 directed streets');
  await dialog.locator('#config-apply').click();await expect(dialog).toBeHidden();
  await expect(panel).toContainText('3 junctions and 2 directed streets, saved on this step');
  await expect(panel).toContainText('Overture Maps Foundation, retrieved 2026-12-05T10:00:00.000Z');
  expect(errors).toEqual([]);
});

/* REVIEW OF PR #22. A network read from a file that names no attribution said ", read 2026-…": a sentence with its
 * subject missing. It says when it was read, and from which file. */
test('a file with no attribution says when it was read, with no stray comma',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  const panel=page.locator('#inspector-content'),dialog=page.locator('#network-config');
  await page.locator('[data-add="network_input"]').click();
  await panel.locator('#configure-step').click();
  const bare={nodes:network.nodes,edges:network.edges,source:'Drawn by hand.'};
  await dialog.locator('#network-upload').setInputFiles({name:'bare.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bare))});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('3 junctions');
  await dialog.locator('#config-apply').click();await expect(dialog).toBeHidden();
  await expect(panel.locator('p.muted').filter({hasText:/^\s*,/})).toHaveCount(0);
  await expect(panel).toContainText('Read from bare.json');
  expect(errors).toEqual([]);
});
