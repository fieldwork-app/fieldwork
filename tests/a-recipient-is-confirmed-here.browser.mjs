import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';
import {collectPageErrors} from './page-errors.mjs';
import {REPO,fakeGitHub} from './fake-github.mjs';

/** A RECIPIENT IS CONFIRMED HERE (the independent review of 2026-12-02, encryption-1). Anyone who can write to the repository can
 *  put a member entry in project.json: a key, and a signature by a key in the same entry, which binds nothing to the
 *  GitHub login; or a key "given" by nobody in particular. Before, the next member to save sealed every file for it and
 *  said nothing. Now such a key is not sealed for until the person saving confirms its print, here; the save names it. */
test.use({serviceWorkers:'block'});
const PASS='correct horse battery staple';

test('a key put in the project file is not sealed for until it is confirmed on this device',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const github=fakeGitHub();
  await page.route('https://api.github.com/**',route=>github.route(route).catch(e=>{errors.push(String(e));return route.abort();}));
  await page.goto('/');await page.waitForSelector('html[data-ready]');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();await page.locator('#credential-new').click();
  await page.locator('#credential-ref').fill('github-shared-test');await page.locator('#credential-provider').fill('github');
  await page.locator('#credential-origin').fill('https://api.github.com');await page.locator('#credential-repository').fill(REPO);await page.locator('#credential-secret').fill('not-a-real-token');
  await page.locator('#credential-add').click();await page.locator('#credential-close').click();
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Measles in Ituri');
  await page.locator('#project-adopt-current').check();
  await page.locator('#project-create').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#workflow-name-edit').fill('Cases by health zone');await page.locator('#project-apply').click();
  await page.locator('#share-name').fill(REPO);await page.locator('#share-send').click();
  await expect(page.locator('#project-shared')).toContainText(`Shared with ${REPO}`);
  await page.locator('#shared-message').fill('First save');await page.locator('#shared-save').click();
  const dialog=page.locator('#identity-dialog');
  await dialog.locator('#identity-name').fill('Ada Lovelace');
  await dialog.locator('#identity-new-passphrase').fill(PASS);await dialog.locator('#identity-confirm').fill(PASS);
  const saving=page.waitForEvent('download');await dialog.locator('#identity-create').click();await saving;
  await dialog.locator('#identity-close').click();
  await page.locator('#shared-check').click();
  await page.locator('[data-member="jlt"]').selectOption('co-author');
  await page.locator('[data-member="rev"]').selectOption('reviewer');
  await page.locator('#shared-save').click();
  await expect(page.locator('#shared-result')).toContainText('Saved.');
  const header=(files,f)=>{const b=Buffer.from(files[f],'base64');return JSON.parse(b.subarray(13,13+b.readUInt32BE(9)).toString());};
  const recipients=()=>{const files=github.filesAt(github.refs.main);
    return [...new Set(Object.keys(files).filter(p=>p.endsWith('.fwsealed')).map(p=>header(files,p).recipients.length))];};
  assert.deepEqual(recipients(),[1]);

  // AS A MERGE FROM GITHUB WOULD BRING IT: jlt's entry with a sealing key, signed by a key in the same entry; rev's with
  // a key "given" by someone. Neither was put there on this device.
  await page.evaluate(async()=>{
    const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
    const sealing=async()=>{const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
      return b64(await crypto.subtle.exportKey('spki',pair.publicKey));};
    const signer=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const sealKey=await sealing(),givenKey=await sealing();
    const statement=JSON.stringify({login:'jlt',name:'J. L. T.',orcid:null,affiliations:[],sealKey});
    const signature=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signer.privateKey,new TextEncoder().encode(statement)));
    const publicKey=b64(await crypto.subtle.exportKey('spki',signer.publicKey));
    const projects=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));
    for(const p of projects)p.members=(p.members??[]).map(m=>m.login==='jlt'?{...m,name:'J. L. T.',sealKey,algorithm:'ECDSA-P256',publicKey,signature}
      :m.login==='rev'?{...m,givenKey,givenBy:'Someone'}:m);
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify(projects));});
  await page.locator('#shared-message').fill('Something else');
  const before=github.refs.main;
  await page.locator('#shared-save').click();
  await expect.poll(()=>github.refs.main!==before).toBe(true);
  assert.deepEqual(recipients(),[1],'sealed for a key nobody here confirmed');
  await expect(page.locator('#toast')).toContainText('Not sealed for until you confirm their key under People: J. L. T., rev');

  // CONFIRMED HERE, by its print: the next save seals every file for jlt too; rev's stays out.
  await page.locator('#shared-check').click();
  const row=page.locator('#shared-people li',{hasText:'jlt'});
  await expect(row.locator('[data-member-key-print]')).toHaveText(/^key [0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/);
  await row.locator('[data-member-key-confirm]').click();
  await expect(row).toContainText('can read it encrypted');
  const after=github.refs.main;
  await page.locator('#shared-message').fill('For jlt');await page.locator('#shared-save').click();
  await expect.poll(()=>github.refs.main!==after).toBe(true);
  assert.deepEqual(recipients(),[2]);
  await expect(page.locator('#toast')).toContainText('Not sealed for until you confirm their key under People: rev');
  expect(errors).toEqual([]);
});
