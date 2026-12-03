import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {readFile} from 'node:fs/promises';
import {createIdentityFile,openIdentityFile} from '../build/identity-file.js';

/** OPENING ONLY OPENS (the practitioner, 2026-11-30: "After I click Open, the dialog offers me to save the identity file
 *  automatically. It should not be automatic, unless I added a new identity item"). A file made before 2026-11-21 has no
 *  key for encrypted backups; it opens as it is, and the key is added, and a new file saved, only when asked. */
const PASS='twelve chars ok';
async function fileWithoutKey(){
  const {file}=await createIdentityFile({name:'A. Field'},PASS,{iterations:1000});
  const outer=JSON.parse(file),bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(PASS),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(outer.kdf.salt),iterations:1000},base,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const iv=bytes(outer.cipher.iv);
  const inner=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes(outer.data))));
  delete inner.sealing;
  const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(inner))));
  let s='';for(const x of data)s+=String.fromCharCode(x);
  return JSON.stringify({...outer,data:btoa(s)});
}

test('opening an identity file saves nothing; a missing backup key is added and saved only when asked',async({page})=>{
  const errors=collectPageErrors(page),old=await fileWithoutKey();
  const downloads=[];page.on('download',d=>downloads.push(d));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#identity-button').click();
  const dialog=page.locator('#identity-dialog');
  await dialog.locator('[data-identity-tab="open"]').click();
  await dialog.locator('#identity-file').setInputFiles({name:'FWID-A-Field.fwid',mimeType:'application/json',buffer:Buffer.from(old)});
  await dialog.locator('#identity-passphrase').fill(PASS);
  await dialog.locator('#identity-open').click();
  await expect(dialog.locator('#identity-status')).toContainText('Open: ');
  await page.waitForTimeout(1000);
  expect(downloads.length,'Open saved a file').toBe(0);
  await expect(dialog.locator('#identity-sealing-missing')).toBeVisible();
  const saving=page.waitForEvent('download');
  await dialog.locator('#identity-sealing-add').click();
  const saved=await readFile(await (await saving).path(),'utf8');
  expect((await openIdentityFile(saved,PASS)).sealing?.publicKey).toBeTruthy();
  await expect(dialog.locator('#identity-sealing-missing')).toBeHidden();
  await expect(dialog.locator('#identity-sealing-part')).toBeVisible();
  expect(downloads.length).toBe(1);
  expect(errors).toEqual([]);
});

/** LOCK FORGETS THE PASSPHRASE (an outside review of 0.203 to 0.210, 2026-12-02): opened from a file without a backup key,
 *  the passphrase was held for adding one, and Lock left it held, so adding the key afterwards opened the identity again
 *  without it. */
test('after Lock, adding a backup key does not open the identity again',async({page})=>{
  const errors=collectPageErrors(page),old=await fileWithoutKey();
  const downloads=[];page.on('download',d=>downloads.push(d));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#identity-button').click();
  const dialog=page.locator('#identity-dialog');
  await dialog.locator('[data-identity-tab="open"]').click();
  await dialog.locator('#identity-file').setInputFiles({name:'FWID-A-Field.fwid',mimeType:'application/json',buffer:Buffer.from(old)});
  await dialog.locator('#identity-passphrase').fill(PASS);
  await dialog.locator('#identity-open').click();
  await expect(dialog.locator('#identity-status')).toContainText('Open: ');
  await dialog.locator('#identity-lock').click();
  await expect(dialog.locator('#identity-status')).not.toContainText('Open: ');
  await page.evaluate(()=>document.querySelector('#identity-sealing-add')?.click());
  await page.waitForTimeout(1000);
  await expect(dialog.locator('#identity-status')).not.toContainText('Open: ');
  expect(downloads.length,'a file was made after Lock').toBe(0);
  expect(errors).toEqual([]);
});
