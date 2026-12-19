import {test,expect} from './fixtures.mjs';

// "In an Inspector panel, it seems we do not have a standardized, user friendly interface because
// we crammed so many things into it. The buttons for Deeper Dive and Manual are very tiny when
// they are the most important links for users and learners." -- 2026-10-21.
test('every panel carries the same block, and its links are controls rather than small print',async({page})=>{
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  // ON THE STANDARD, WHICH IS NOW EVERY LIVE WIDGET (experiment 186; 0.234 item 10 moved the last three). Study area
  // moved on 2026-11-09, Polygon layer on 2026-12-07, Combined area, Fill interior gaps and Point grid on 2026-12-18.
  // So the block is in Learn and record, AFTER the settings, and this asserts that rather than the older layout --
  // there is no longer a live widget drawing the older one to assert it on.
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator('#node-library [data-add="summarize_combined_area"]').click();
  const block=page.locator('#inspector-content .learn-block');
  await expect(block).toBeVisible();
  // In Learn and record, which is the last section: the settings come first.
  const placed=await page.evaluate(()=>{
    const body=document.querySelector('#inspector-content');
    const learn=body.querySelector('.learn-block');
    const section=learn?.closest('[data-standard-section]')??learn?.closest('section');
    const configure=body.querySelector('#configure-step');
    if(!learn||!configure)return null;
    // DOCUMENT_POSITION_PRECEDING: Configure… comes before the block.
    return {after:!!(learn.compareDocumentPosition(configure)&Node.DOCUMENT_POSITION_PRECEDING),
      heading:section?.querySelector('h3,h4,.inspector-section')?.textContent?.trim()??''};
  });
  expect(placed.after).toBe(true);
  expect(placed.heading).toMatch(/Learn and record/);
  // At the size of a control: the manual used to be 10px text.
  for(const link of await block.locator('.learn-link').all()){
    const box=await link.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(30);
    expect(box.width).toBeGreaterThanOrEqual(90);
  }
  await expect(block.locator('#open-manual')).toHaveText(/Manual/);
  await block.locator('#open-manual').click();
  await expect(page.locator('#manual-dialog')).toBeVisible();
});

test('a widget with neither a page nor a notebook shows no empty frame',async({page})=>{
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  // `alert` stood here until it was retired on 2026-10-25. `table_input` is the replacement for
  // the same reason alert was chosen: of the widgets offered on an empty canvas it is the one
  // with no manual page, which is what this test needs.
  await page.locator('#node-library [data-add="table_input"]').click();
  const block=page.locator('#inspector-content .learn-block');
  if(await block.count()){
    // If it is there at all, it carries at least one real link.
    await expect(block.locator('.learn-link')).not.toHaveCount(0);
  }
});
