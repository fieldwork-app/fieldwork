import {test,expect} from './fixtures.mjs';

/** A FIGURE THAT ARRIVES IS PUT IN ITS PLACE, AND NOTES IS NOT DRAWN AGAIN (0.237, found by Verify on WebKit 2026-12-22
 *  and 2026-12-23). Each map, chart and network in Notes is drawn after the view opens, and each one that arrived drew
 *  the whole view again: its tab bar too, so the Gallery tab a reader, or a test, was about to click was a new element
 *  each time. The charts example has dozens of figures, and on WebKit the redraws ran past the 15 s a click waits.
 *  Counted, not timed, so it holds on any browser: after a fresh run, opening Notes draws its tab bar once, and the
 *  figures that arrive afterwards leave it, and the reader's place, where they are. */
test.use({serviceWorkers:'block'});
test('figures arriving in Notes fill their places without drawing the view again',async({page})=>{
  test.setTimeout(600000);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  const id='urn:fieldwork:example:south-london-1854';
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator(`[data-example-status="${id}"]`)).toContainText('digest matched',{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:300000});}
  // A FRESH RUN OF THE OPEN WORKFLOW, so every figure Notes shows for it is still to be drawn.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:120000});
  // EACH TIME NOTES IS DRAWN WHOLE, its own children are replaced, the tab bar among them where it has one. Counted by
  // the Notes heading each draw writes, not by changes: a project writing towards targets has its tab panels added in a
  // second step of the same draw (drawNotesTabs), which counted as a second draw once South London gained targets
  // (2026-12-28).
  await page.evaluate(()=>{const w=window;w.__drawn=0;
    new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.classList?.contains('notes-head'))w.__drawn++;})
      .observe(document.querySelector('#notes-view'),{childList:true});});
  await page.locator('[data-view="notes"]').click();
  const notes=page.locator('#notes-view');
  await expect(notes.locator('[data-figure] svg').first()).toBeVisible({timeout:120000});
  await expect(notes.getByText(/^Drawing the (map|network|chart)/)).toHaveCount(0,{timeout:120000});
  const drawn=await notes.locator('[data-figure="map"] svg, [data-figure="chart"] svg').count();
  expect(drawn,'figures drawn in Notes').toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.__drawn),'times Notes was drawn whole').toBe(1);
});
