import {test,expect} from './fixtures.mjs';

/** NO FINE PRINT IN A WRITE-UP'S FIGURES (0.228 item 7, 2026-12-12; the target outputs audit's A8). A figure was drawn
 *  wider than the page's column and shrunk to fit it, so its 14 px text was read at 10.2 px on a map and 7.9 px on a
 *  chart. Measured as a reader meets it: each SVG text's size times the figure's scale, in South London's publication. */
test.use({serviceWorkers:'block'});
test('every text in a publication figure is 14 px or more as drawn on the page',async({page})=>{
  test.setTimeout(600000);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:300000});}
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="publication"]').click();
  const paper=page.locator('#publication-view .publication-page');
  await expect(paper.locator('[data-figure="map"] svg').first()).toBeVisible({timeout:120000});
  await expect(paper.locator('[data-figure="chart"] svg').first()).toBeVisible({timeout:120000});
  await expect(paper).not.toContainText('Drawing the',{timeout:120000});
  const small=await paper.evaluate(root=>[...root.querySelectorAll('[data-figure] svg text')]
    .filter(t=>t.textContent.trim()&&t.getClientRects().length)
    .map(t=>{const m=t.getScreenCTM();return {fig:t.closest('[data-figure]').dataset.figure,text:t.textContent.trim().slice(0,30),
      px:+(parseFloat(getComputedStyle(t).fontSize)*(m?Math.hypot(m.a,m.b):1)).toFixed(1)};})
    .filter(s=>s.px<13.9));
  await paper.locator('[data-figure="map"]').first().screenshot({path:'test-results/write-up-map-at-column-width.png'}).catch(()=>{});
  await paper.locator('[data-figure="chart"]').first().screenshot({path:'test-results/write-up-chart-at-column-width.png'}).catch(()=>{});
  expect(small,'text under 14 px in a figure').toEqual([]);
});
