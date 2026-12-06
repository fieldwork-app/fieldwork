import {test,expect} from './fixtures.mjs';

/** A DETACHED MANUAL SCROLLS BY THE WHEEL WHILE A DIALOG IS OPEN (found 2026-12-01, fixing Credentials beside its
 *  manual): moved inside the modal, the panel scrolled by the wheel in Chromium and not in WebKit. Run on both engines;
 *  the wheel is sent over the panel's text, as a reader's would be. */
test('the wheel scrolls a detached manual beside an open dialog',async({page})=>{
  await page.setViewportSize({width:1400,height:800});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#credentials-button').click();
  await page.locator('#credential-manual').click();
  await page.locator('#manual-dialog #manual-detach-page').click();
  const panel=page.locator('#widget-manual-float');
  await expect(panel).toBeVisible();
  // The panel's scrolling box: the panel itself or the element inside it that overflows.
  const scroller=await panel.evaluateHandle(p=>[p,...p.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+20&&
    ['auto','scroll'].includes(getComputedStyle(e).overflowY))??null);
  expect(await scroller.evaluate(e=>!!e),'the manual is longer than its panel, so there is something to scroll').toBe(true);
  const box=await scroller.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  expect(await scroller.evaluate(e=>e.scrollTop)).toBe(0);
  await page.mouse.move(box.x,box.y);
  await page.mouse.wheel(0,400);
  await expect.poll(()=>scroller.evaluate(e=>e.scrollTop),{timeout:5000}).toBeGreaterThan(0);
  await expect(page.locator('dialog[open]:modal')).not.toHaveCount(0);
});
