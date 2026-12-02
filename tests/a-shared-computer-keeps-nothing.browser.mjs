import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** ON A SHARED COMPUTER, NOTHING IS KEPT THROUGH A RELOAD (the independent review of 2026-12-02, encryption-2). An
 *  identity or Credentials kept through a reload sit in this browser's storage beside the key that decrypts them, so a
 *  copy of the browser's files recovers them. The practitioner, 2026-12-02: keeping stays the default, said plainly,
 *  with an option *"to be checked by user if the laptop or computer is shared"*. Checked, what was kept is removed and
 *  a reload asks again. And a kept copy past its time is removed when Fieldwork starts, not only when it is next asked
 *  for. */
const PASS='correct horse battery staple';
const keptNames=page=>page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('fieldwork-unlocked-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  try{if(!db.objectStoreNames.contains('kept'))return [];
    return await new Promise(resolve=>{const r=db.transaction('kept','readonly').objectStore('kept').getAllKeys();r.onsuccess=()=>resolve(r.result.filter(k=>k!=='wrap-key'));});}
  finally{db.close();}});

test('checked, nothing is kept and a reload asks again; a copy past its time is removed at start',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#identity-button').click();
  const dialog=page.locator('#identity-dialog');
  await dialog.locator('#identity-name').fill('Ada Lovelace');
  await dialog.locator('#identity-new-passphrase').fill(PASS);await dialog.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');await dialog.locator('#identity-create').click();await saving;
  await expect.poll(()=>keptNames(page)).toEqual(['identity']);
  // SAID PLAINLY beside the choice, and off by default.
  const shared=dialog.locator('#identity-shared-computer');
  await expect(shared).not.toBeChecked();
  await expect(dialog.locator('[data-shared-computer-said]')).toContainText('Anyone who copies this browser’s files');
  await shared.check();
  await expect.poll(()=>keptNames(page)).toEqual([]);
  await dialog.locator('#identity-close').click();
  await page.reload();await page.waitForSelector('html[data-ready]');
  await expect(page.locator('#identity-button')).toHaveAttribute('aria-label','Identity');
  // ONE SETTING FOR THIS DEVICE: Credentials shows it checked too.
  await page.locator('#credentials-button').click();
  await expect(page.locator('#credentials-shared-computer')).toBeChecked();
  await page.locator('#credentials-shared-computer').uncheck();
  await page.locator('#credential-close').click();

  // A COPY PAST ITS TIME, left by a tab closed before it locked: removed when Fieldwork starts.
  await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('fieldwork-unlocked-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    await new Promise(resolve=>{const t=db.transaction('kept','readwrite');
      t.objectStore('kept').put({iv:new Uint8Array(12),data:new ArrayBuffer(8),expiresAt:Date.now()-1000,keptAt:Date.now()-60_000},'credentials');t.oncomplete=resolve;});
    db.close();});
  await expect.poll(()=>keptNames(page)).toEqual(['credentials']);
  await page.reload();await page.waitForSelector('html[data-ready]');
  await expect.poll(()=>keptNames(page)).toEqual([]);
  expect(errors).toEqual([]);
});
