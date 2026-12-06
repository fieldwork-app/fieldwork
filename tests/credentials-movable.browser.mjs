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

/** WITH ITS MANUAL DETACHED (the practitioner, 2026-12-01: "Still could not move Credentials dialog around", then "once
 *  the manual is detached, the dialog should become movable"). The detached manual opened over the dialog's title and,
 *  placed inside the open dialog, caught the drag there. Now the dialog steps beside the manual when it is detached, its
 *  title stays above the manual, and while the manual is out the dialog moves by any empty part. */
test('detaching its manual sets Credentials beside it, and the dialog moves by its title or any empty part',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();
  const dialog=page.locator('#credential-dialog'),title=dialog.locator('#credential-title');
  await dialog.locator('#credential-manual').click();
  await page.locator('#manual-detach-page').click();
  const manual=page.locator('#widget-manual-float');
  await expect(manual).toBeVisible();
  // THE MANUAL MOVED BY ITS TITLE'S WORDS, and nothing selected (the same press as the dialog's, in manual.ts).
  const head=manual.locator('.manual-float-head'),hb=await head.boundingBox(),mb=await manual.boundingBox();
  await page.mouse.move(hb.x+14,hb.y+hb.height/2);await page.mouse.down();
  await page.mouse.move(hb.x+14,hb.y+hb.height/2+60,{steps:8});await page.mouse.up();
  expect((await manual.boundingBox()).y-mb.y,'the manual moved by its title').toBeGreaterThan(40);
  expect(await page.evaluate(()=>String(getSelection())),'no words of the manual selected').toBe('');
  await page.mouse.move(hb.x+14,hb.y+hb.height/2+60);await page.mouse.down();
  await page.mouse.move(hb.x+14,hb.y+hb.height/2,{steps:8});await page.mouse.up();
  // BESIDE IT, WITHOUT A DRAG.
  await expect.poll(async()=>{const [m,c]=[await manual.boundingBox(),await dialog.boundingBox()];return c.x-(m.x+m.width);},
    'beside the manual, not over it').toBeGreaterThanOrEqual(0);
  // IN THE TOP LAYER, inside the dialog (the practitioner, 2026-12-02, Safari on 0.211.0: the manual cut off at the dialog's
  // edge): a popover, so no ancestor's overflow clips it, and still inside the dialog, so the modal leaves it usable.
  expect(await manual.evaluate(m=>m.matches(':popover-open')&&!!m.closest('#credential-dialog')),'a popover inside the dialog').toBe(true);
  // BY ITS TITLE, from the very start of the word.
  let grip=await title.boundingBox(),before=await dialog.boundingBox();
  await page.mouse.move(grip.x+4,grip.y+grip.height/2);await page.mouse.down();
  await page.mouse.move(grip.x-196,grip.y+grip.height/2+30,{steps:8});await page.mouse.up();
  expect(before.x-(await dialog.boundingBox()).x,'moved left by the title').toBeGreaterThan(150);
  // BY AN EMPTY PART: the space right of the title.
  grip=await title.boundingBox();before=await dialog.boundingBox();
  const x=before.x+before.width-30,y=grip.y+grip.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+120,y+20,{steps:8});await page.mouse.up();
  expect((await dialog.boundingBox()).x-before.x,'moved by an empty part').toBeGreaterThan(80);
  // NOTHING SELECTED BY A DRAG (Verify on WebKit, 2026-12-03 to 05, three runs: the press on an empty part began a text
  // selection, every word of the dialog highlighted, and the dialog moved 15 px rather than following the pointer).
  expect(await page.evaluate(()=>String(getSelection())),'no text selected by the drag').toBe('');
  // BY ITS WORDS, which are not a control either: where the press lands on a sentence, as CI's fonts put it.
  const words=await dialog.evaluate(d=>{
    for(const p of d.querySelectorAll('p')){
      if(p.closest('.manual-float'))continue;
      const r=p.getBoundingClientRect(),x=r.left+20,y=r.top+r.height/2;
      if(r.width>40&&document.elementFromPoint(x,y)===p)return {x,y};
    }
    return null;});
  expect(words,'a sentence of the dialog, uncovered').not.toBeNull();before=await dialog.boundingBox();
  await page.mouse.move(words.x,words.y);await page.mouse.down();
  await page.mouse.move(words.x+100,words.y+10,{steps:8});await page.mouse.up();
  expect((await dialog.boundingBox()).x-before.x,'moved by its words').toBeGreaterThan(80);
  expect(await page.evaluate(()=>String(getSelection())),'no words selected by the drag').toBe('');
  // A DRAG THE BROWSER CANCELS ENDS THERE (Copilot's review of PR #16): no pointerup comes, and the dialog must not
  // follow the pointer afterwards.
  before=await dialog.boundingBox();
  await page.mouse.move(before.x+before.width-30,y);await page.mouse.down();
  await dialog.evaluate(d=>d.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));
  await page.mouse.move(before.x+before.width-30-150,y+40,{steps:8});await page.mouse.up();
  expect(Math.abs((await dialog.boundingBox()).x-before.x),'still after a cancelled drag').toBeLessThan(2);
  // NOT FROM THE BACKDROP (Copilot's review of PR #16): a press outside the dialog reaches it with the dialog as its
  // target, and dragged it from outside.
  before=await dialog.boundingBox();
  const ox=Math.min(1390,before.x+before.width+20),oy=Math.min(890,before.y+before.height+20);
  await page.mouse.move(ox,oy);await page.mouse.down();await page.mouse.move(ox-150,oy-40,{steps:8});await page.mouse.up();
  expect(Math.abs((await dialog.boundingBox()).x-before.x),'still after a drag on the backdrop').toBeLessThan(2);
  // A FIELD STILL TAKES TYPING, the manual still closes, and Escape closes the dialog.
  await dialog.locator('#credential-password').fill('example');
  await expect(dialog.locator('#credential-password')).toHaveValue('example');
  await manual.locator('#widget-manual-float-close').click();
  await expect(manual).toHaveCount(0);
  await dialog.locator('#credential-password').press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** OPENED WITH THE MANUAL ALREADY DETACHED (the practitioner, 2026-12-02, a screenshot: "It looks like a layering
 *  problem"). The detached manual is kept through a reload, where the dialog was moved is not, so after a reload
 *  Credentials opened centred over the manual, its title over the manual's header. Opened beside it now. */
test('opened after a reload with its manual still detached, Credentials sits beside the manual',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1288,height:708});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();
  await page.locator('#credential-dialog #credential-manual').click();
  await page.locator('#manual-detach-page').click();
  await page.locator('#credential-close').click();
  await page.reload();await page.waitForSelector('html[data-ready]');
  await expect(page.locator('#widget-manual-float')).toBeVisible();
  await page.locator('#credentials-button').click();
  const dialog=page.locator('#credential-dialog'),manual=page.locator('#widget-manual-float');
  await expect.poll(async()=>{const [m,c]=[await manual.boundingBox(),await dialog.boundingBox()];return c.x-(m.x+m.width);},
    'beside the manual, not over it').toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

/** SIDE BY SIDE IN A SMALLER WINDOW (the practitioner, Safari, 2026-12-05: the detached manual over Credentials' form,
 *  and running off the window's left edge). At 1,148 by 800 there is room for both, 420 and 520 px wide: the manual was
 *  left where it opened, and Credentials put under it at the window's edge. */
test('in a window with room for both, the detached manual and Credentials sit side by side, each wholly on screen',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1148,height:800});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#credentials-button').click();
  const dialog=page.locator('#credential-dialog');
  await dialog.locator('#credential-manual').click();
  await page.locator('#manual-detach-page').click();
  const manual=page.locator('#widget-manual-float');
  await expect(manual).toBeVisible();
  await expect.poll(async()=>{
    const [m,d]=[await manual.boundingBox(),await dialog.boundingBox()];
    const apart=m.x+m.width<=d.x||d.x+d.width<=m.x;
    const inside=[m,d].every(b=>b.x>=0&&b.x+b.width<=1148);
    return apart&&inside;
  },'side by side, neither over the other, both inside the window').toBe(true);
  // DRAGGED PAST THE LEFT EDGE, it stops there: its title and the start of every line stay in the window.
  const hb=await manual.locator('.manual-float-head').boundingBox();
  await page.mouse.move(hb.x+14,hb.y+hb.height/2);await page.mouse.down();
  await page.mouse.move(hb.x+14-400,hb.y+hb.height/2,{steps:8});await page.mouse.up();
  expect((await manual.boundingBox()).x,'not past the window\'s left edge').toBeGreaterThanOrEqual(0);
  // NOR PAST THE RIGHT (the practitioner, Chrome and Safari, 2026-12-05: Credentials over the window's right edge):
  // each, where it fits, stays wholly in the window.
  const mh=await manual.locator('.manual-float-head').boundingBox();
  await page.mouse.move(mh.x+14,mh.y+mh.height/2);await page.mouse.down();
  await page.mouse.move(mh.x+14+1200,mh.y+mh.height/2,{steps:8});await page.mouse.up();
  const m=await manual.boundingBox();
  expect(m.x+m.width,'the manual not past the window\'s right edge').toBeLessThanOrEqual(1148);
  const title=dialog.locator('#credential-title'),tb=await title.boundingBox();
  await page.mouse.move(tb.x+4,tb.y+tb.height/2);await page.mouse.down();
  await page.mouse.move(tb.x+4+1200,tb.y+tb.height/2,{steps:8});await page.mouse.up();
  const d=await dialog.boundingBox();
  expect(d.x+d.width,'Credentials not past the window\'s right edge').toBeLessThanOrEqual(1148);
  expect(errors).toEqual([]);
});
