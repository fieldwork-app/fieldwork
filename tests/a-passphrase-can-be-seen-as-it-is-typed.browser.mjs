import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';

// id-4 (0.237): twelve passphrase and key fields, none of which could be shown as typed, and two dialogs that ask for
// a long passphrase twice with no recovery once it is mistyped. For a practitioner with low vision, dots cannot be
// checked. Every such field has a Show button beside it; shown, the text is not sent to a spell checker; closing the
// dialog hides it again.
const exercised=[];
async function eachField(page,dialog,expected){
  const fields=dialog.locator('input[data-passphrase]');
  await expect(fields).toHaveCount(expected);
  assert.equal(await dialog.locator('input[type="password"]:not([data-passphrase])').count(),0,'every password field has a Show button');
  for(let i=0;i<expected;i++){
    const field=fields.nth(i),id=await field.getAttribute('id');
    const show=dialog.locator(`button[aria-controls="${id}"]`);
    if(!await field.isVisible())continue;exercised.push(id);
    await expect(show).toHaveText('Show');await expect(show).toHaveAttribute('aria-pressed','false');
    const box=await show.boundingBox();assert.ok(box.height>=32&&box.width>=32,`${id}: the Show button is ${box.width}×${box.height}`);
    assert.ok(parseFloat(await show.evaluate(b=>getComputedStyle(b).fontSize))>=14,`${id}: 14 px or more`);
    await field.fill('a long passphrase');await show.click();
    await expect(field).toHaveAttribute('type','text');await expect(field).toHaveAttribute('spellcheck','false');
    await expect(show).toHaveAttribute('aria-pressed','true');await expect(show).toHaveText('Hide');
    await expect(field).toHaveValue('a long passphrase');
    await show.press('Enter');await expect(field).toHaveAttribute('type','password');await expect(show).toHaveText('Show');
    await show.click();await expect(field).toHaveAttribute('type','text');
  }
}

test('every passphrase field can be shown as typed, and is hidden again when its dialog closes',async({page})=>{
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});

  await page.locator('#credentials-button').click();await page.locator('#credential-new').click();
  const credentials=page.locator('#credential-dialog');await eachField(page,credentials,3);
  await page.locator('#credential-close').click();await expect(credentials).toHaveCount(0);

  await page.locator('#identity-button').click();const identity=page.locator('#identity-dialog');
  await identity.locator('#identity-tab-make').click();
  await eachField(page,identity,4);
  await identity.locator('#identity-tab-open').click();await eachField(page,identity,4);
  await page.keyboard.press('Escape');await expect(identity).not.toBeVisible();
  // CLOSED, HIDDEN AGAIN: this dialog is kept between openings, so the field would otherwise stay shown.
  await page.locator('#identity-button').click();
  for(const field of await identity.locator('input[data-passphrase]').all())await expect(field).toHaveAttribute('type','password');
  await page.keyboard.press('Escape');

  await page.locator('#backup-button').click();await page.locator('#encrypted-export').click();
  await eachField(page,page.locator('#package-dialog'),2);
  await page.locator('#package-cancel').click();

  await page.locator('#backup-button').click();await page.locator('#backup-workflow-sealed').click();
  const seal=page.locator('dialog:has(#seal-pass)');await seal.locator('#seal-pass-part summary').click();
  await eachField(page,seal,2);
  // NOT REACHED HERE: the field for changing an open identity's passphrase, and the one for opening a sealed backup.
  // Both take their button from the same call as the ten that are.
  assert.deepEqual([...new Set(exercised)].sort(),['credential-confirm','credential-password','credential-secret',
    'identity-confirm','identity-new-passphrase','identity-passphrase','package-confirm','package-password','seal-pass','seal-pass-again']);
});
