import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** CREDENTIALS MOVED BESIDE ITS MANUAL (the practitioner, 2026-11-30: "We can make the Credentials dialog draggable to
 *  the right such that if I detach the manual I can see them both"). Dragged by its title; kept where it was left when it
 *  is closed and opened again in the same tab. */
test('the Credentials dialog moves by its title, and reopens where it was left',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1600,height:1000});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();
  const dialog=page.locator('#credential-dialog'),title=dialog.locator('#credential-title');
  await expect(dialog).toBeVisible();
  const before=await dialog.boundingBox(),grip=await title.boundingBox();
  await page.mouse.move(grip.x+20,grip.y+grip.height/2);await page.mouse.down();
  await page.mouse.move(grip.x+220,grip.y+grip.height/2+10,{steps:8});await page.mouse.move(grip.x+320,grip.y+grip.height/2+10,{steps:4});
  await page.mouse.up();
  const after=await dialog.boundingBox();
  expect(after.x-before.x,'moved right by the drag').toBeGreaterThan(250);
  expect(after.x+120,'still on screen').toBeLessThanOrEqual(1600);
  await dialog.locator('#credential-close').click();
  await expect(dialog).toHaveCount(0);
  await page.locator('#credentials-button').click();
  const again=await page.locator('#credential-dialog').boundingBox();
  expect(Math.abs(again.x-after.x),'reopened where it was left').toBeLessThan(2);
  expect(errors).toEqual([]);
});

/** PR #14's Copilot review, third round (2026-11-30): dragged to the right of a wide window and the window then narrowed,
 *  the dialog stayed where it was, its title off screen, behind a modal nothing else could be clicked through. */
test('the Credentials dialog comes back on screen when the window narrows',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1600,height:1000});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();
  const dialog=page.locator('#credential-dialog'),title=dialog.locator('#credential-title');
  const grip=await title.boundingBox();
  await page.mouse.move(grip.x+20,grip.y+grip.height/2);await page.mouse.down();
  await page.mouse.move(grip.x+600,grip.y+grip.height/2,{steps:10});await page.mouse.up();
  expect((await dialog.boundingBox()).x,'dragged far right').toBeGreaterThan(900);
  await page.setViewportSize({width:800,height:700});
  await expect.poll(async()=>(await title.boundingBox()).x,'its title reachable').toBeLessThan(800-100);
  expect(errors).toEqual([]);
});
