import {test,expect} from './fixtures.mjs';

// THE LOCK'S WARNING OVER AN OPEN DIALOG (id-1, 0.237; the practitioner, 2026-12-24: "Proceed with id-1 after
// committing"). A modal dialog makes everything outside it inert and draws over it, and the warning was a plain element
// at the end of the page: with Configure…, the catalog or a full-screen reader open, the minute's warning could not be
// seen, reached by keyboard or pressed, and the keys locked. WCAG 2.2.1 Timing adjustable, 2.4.11 Focus not obscured.
const secret='test-key-not-real-837492';
test('a minute before the lock, the warning shows over an open dialog, and Keep them open works from there',async({page})=>{
  await page.clock.install();await page.goto('/?example=blank');
  await page.locator('#credentials-button').click();await page.locator('#credential-new').click();
  await page.locator('#credential-ref').fill('example');await page.locator('#credential-provider').fill('healthsites');
  await page.locator('#credential-origin').fill('https://healthsites.io');await page.locator('#credential-secret').fill(secret);
  await page.locator('#credential-add').click();await page.locator('#credential-close').click();
  // A modal dialog open, as a practitioner reading the catalog would have it.
  await page.locator('#open-catalog').click();
  await expect.poll(()=>page.evaluate(()=>document.querySelectorAll('dialog:modal').length)).toBeGreaterThan(0);
  await page.clock.fastForward(14*60*1000+15_000);
  const warning=page.locator('#lock-warning');
  await expect(warning).toBeVisible();
  await expect(warning).toContainText('Your credentials will lock in under a minute without use.');
  // NOT INERT, and on top: what is drawn at the button's centre is the button.
  const keep=page.locator('#lock-keep');
  expect(await keep.evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b&&!b.closest('[inert]')&&b.matches(':not(:disabled)');})).toBe(true);
  // BY KEYBOARD, inside the dialog that is open.
  await keep.focus();await expect(keep).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(warning).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>document.querySelectorAll('dialog:modal').length)).toBeGreaterThan(0);
  await page.clock.fastForward(2*60*1000);
  await expect(page.locator('#credentials-button')).toContainText('unlocked');
});

test('the warning leaves with a closed dialog and is still there for the next lock',async({page})=>{
  await page.clock.install();await page.goto('/?example=blank');
  await page.locator('#credentials-button').click();await page.locator('#credential-new').click();
  await page.locator('#credential-ref').fill('example');await page.locator('#credential-provider').fill('healthsites');
  await page.locator('#credential-origin').fill('https://healthsites.io');await page.locator('#credential-secret').fill(secret);
  await page.locator('#credential-add').click();await page.locator('#credential-close').click();
  await page.locator('#open-catalog').click();
  await page.clock.fastForward(14*60*1000+15_000);
  await expect(page.locator('#lock-warning')).toBeVisible();
  // The dialog closed and gone, the warning is on the page itself, still pressable.
  await page.keyboard.press('Escape');
  await expect.poll(()=>page.evaluate(()=>document.querySelectorAll('dialog:modal').length)).toBe(0);
  await page.clock.fastForward(2_000);
  await expect(page.locator('#lock-warning')).toBeVisible();
  await page.locator('#lock-keep').click();
  await expect(page.locator('#lock-warning')).toBeHidden();
});
