import {test,expect} from './fixtures.mjs';

/** ONE MANUAL, HOWEVER MANY TIMES IT IS ASKED FOR (PR #60 review, 2026-12-16).
 *
 *  Since the pages load on first use, a click while they are loading queues a callback that opens the manual when they
 *  arrive. Two clicks queued two, and both appended a <dialog id="manual-dialog">: two modals with the same id, one
 *  over the other, and closing the top left the other behind it. */
test('clicking Manual twice while its pages load opens one manual, not two',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#credentials-button').click();
  // BOTH CLICKS IN ONE TASK. Two Playwright clicks, even awaited together, are two actionability checks and run one
  // after the other: on a loaded machine the first dialog is open before the second is tried, which then cannot land
  // because the modal covers the button, and the test fails on its own setup rather than on the manual (seen in the
  // gate, 2026-12-16). Dispatched in the page they are genuinely simultaneous, which is the case being tested.
  await page.evaluate(()=>{const button=document.getElementById('credential-manual');button.click();button.click();});
  await expect(page.locator('#manual-dialog')).toHaveCount(1,{timeout:15000});
  await page.locator('#manual-dialog #manual-close').click();
  await expect(page.locator('#manual-dialog')).toHaveCount(0);
});
