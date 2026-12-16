import {test,expect} from './fixtures.mjs';

/** A NOTE'S WORDS ARE AS WIDE AS THE PANE, AND A WIDE TABLE SCROLLS INSIDE ITS OWN CARD.
 *
 *  The practitioner, 2026-12-16, from a screenshot of Hagelloch's Notes tab: *"the right side of the
 *  middle pane - content is cut off"*. The sentences ran under the Inspector and off the panel, a
 *  word or two lost from every line, and only the Results section was affected.
 *
 *  Measured that day: the list of a section is a grid, and a grid's automatic column is as wide as
 *  its widest item. One item was a figure holding a 16-column table whose cells do not wrap, so the
 *  column grew to 2,985 px inside a pane of 832 and every article -- every paragraph of prose, in
 *  every note of that section -- was laid out at that width and clipped. A figure already scrolls
 *  within itself, which is where a wide table belongs; nothing else should ever be wider than the
 *  pane. */
test('a wide figure scrolls inside its card and leaves every note as wide as the pane',async({page})=>{
  await page.goto('/?example=hagelloch-cluster');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  await expect(page.locator('.notes-note').first()).toBeVisible({timeout:30000});

  // The section that holds the figures is the one that overflowed; every section is measured.
  const sections=await page.locator('.notes-drop').evaluateAll(drops=>drops.map(d=>({
    section:d.closest('.notes-part')?.dataset?.section??'',over:d.scrollWidth-d.clientWidth})));
  expect(sections.length).toBeGreaterThan(0);
  expect(sections.filter(s=>s.over>1)).toEqual([]);

  // The pane itself: no sentence reaches past its right edge.
  const past=await page.locator('.notes-view').evaluate(view=>{
    const edge=view.getBoundingClientRect().right;
    return [...view.querySelectorAll('.prose p,.notes-note>p')]
      .filter(p=>p.getBoundingClientRect().right>edge+1).length;});
  expect(past).toBe(0);

  // And the table is not cut off instead: it scrolls within the figure that holds it.
  const figure=await page.locator('.notes-figure').evaluateAll(figures=>figures
    .map(f=>({scrolls:f.scrollWidth>f.clientWidth+1,overflowX:getComputedStyle(f).overflowX}))
    .find(f=>f.scrolls)??null);
  expect(figure).not.toBeNull();
  expect(figure.overflowX).toBe('auto');
});
