import {expect} from './fixtures.mjs';

/** Street network's settings are in its Configure… dialog since 2026-11-23, and getting the network is too since
 *  2026-12-03: open it on the selected step, choose, Apply. With `apply:false` the dialog is left open and returned. */
export async function configureNetwork(page,{method,mode,apply=true}={}){
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#network-config');
  await expect(dialog).toBeVisible();
  if(method)await dialog.locator('#network-input-method').selectOption(method);
  if(mode)await dialog.locator('#network-travel-mode').selectOption(mode);
  if(!apply)return dialog;
  await applyNetwork(page);
  return dialog;
}

/** Apply, and wait for the dialog to close. AN APPLY DURING A RUN is held, the draft kept, until pressed again once the
 *  run is done (0.171.0). */
export async function applyNetwork(page,{timeout=90000}={}){
  const dialog=page.locator('#network-config');
  await expect(async()=>{
    if(await dialog.isVisible())await dialog.locator('#config-apply').click();
    await expect(dialog).toBeHidden({timeout:1000});
  }).toPass({timeout});
}

/** Download from OpenStreetMap in Configure…, wait until the dialog holds the network, and Apply to keep it. */
export async function downloadNetwork(page,{method='osm',mode,timeout=60000}={}){
  const dialog=await configureNetwork(page,{method,mode,apply:false});
  await dialog.locator('#download-network').click();
  await expect(dialog.locator('[data-network-acquired]')).toBeVisible({timeout});
  await applyNetwork(page);
}
