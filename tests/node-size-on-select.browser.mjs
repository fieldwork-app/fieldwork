import {test,expect} from './fixtures.mjs';

/** A NODE IS THE SAME SIZE SELECTED AS NOT (the practitioner, 2026-11-28, option A). From 0.204.0 the selected node
 *  showed its widget's description and grew downward by it, over the node beneath: on Linux WebKit, whose text runs
 *  wider, Hagelloch's cases node covered its study area by 48 px at 0.204.7, and a click meant for the node below
 *  landed on the selected one. Measured here on the Hagelloch example, whose Point data node has the longest
 *  description of the sources. */
test('selecting a node does not change its size',async({page})=>{
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const cases=page.locator('.react-flow__node[data-id="cases"]');
  const curve=page.locator('.react-flow__node[data-id="curve"]');
  await expect(cases).toBeVisible({timeout:30000});
  // AFTER THE OPENING RUN: it rewrites a node's status line, a pixel on WebKit, which read as selection changing it.
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await curve.click();
  await expect(cases).not.toHaveClass(/selected/);
  const before=await cases.evaluate(el=>({w:el.offsetWidth,h:el.offsetHeight}));
  await cases.click();
  await expect(cases).toHaveClass(/selected/);
  const after=await cases.evaluate(el=>({w:el.offsetWidth,h:el.offsetHeight}));
  expect(after).toEqual(before);
});

/** THE DESCRIPTION ON HOVER (the practitioner, 2026-11-28: "Description can also be on hover"). Off the canvas since
 *  option A, it shows when a node or a widget in the library is pointed at: in Fieldwork's own box, at 14 px or more
 *  (the browser's title box draws smaller system text), over the canvas rather than inside the node's height. */
const DESCRIPTION=/Import point observations or generate synthetic records/;
const fontPx=locator=>locator.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
const height=locator=>locator.evaluate(el=>el.offsetHeight);

test('pointing at a node shows its widget description, and the node keeps its size',async({page})=>{
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const cases=page.locator('.react-flow__node[data-id="cases"]');
  await expect(cases).toBeVisible({timeout:30000});
  // Measured once the example's opening run has finished and nothing else is selected: the run rewrites the node's
  // status line (a pixel, read as the hover changing the size until this waited for it), and a selected node's
  // border is thicker.
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('.react-flow__node[data-id="curve"]').click();
  await expect(cases).not.toHaveClass(/selected/);
  await page.mouse.move(5,5);
  const tip=cases.locator('.hover-description');
  await expect(tip).toBeHidden();
  const before=await height(cases);
  await cases.locator('.node-heading').hover();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(DESCRIPTION);
  expect(await fontPx(tip)).toBeGreaterThanOrEqual(14);
  expect(await height(cases)).toBe(before);
});

test('pointing at a widget in the library shows its description',async({page})=>{
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  const tile=page.locator('#node-library [data-add="point_input"]');
  await expect(tile).toBeVisible({timeout:30000});
  const tip=tile.locator('.hover-description');
  await expect(tip).toBeHidden();
  await tile.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(DESCRIPTION);
  expect(await fontPx(tip)).toBeGreaterThanOrEqual(14);
});

/** NOT BEHIND ITS NEIGHBOURS, NOT CUT OFF (the practitioner, 2026-11-28: "the widget palette has hover text but it
 *  displays behind the widget itself"). The tip under one library tile was painted over by the tiles below it, and ran
 *  past the library's edge, which clipped it. Checked where it is read: what is on top at points across the tip. */
test('a library widget\'s description is on top of the tiles below it and inside the library',async({page})=>{
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  // LINE LAYER, as in the report: mid-list, with tiles below it whose own boxes the tip crosses.
  const tile=page.locator('#node-library [data-add="line_input"]');
  await expect(tile).toBeVisible({timeout:30000});
  await tile.evaluate(el=>el.scrollIntoView({block:'center'}));
  await tile.hover();
  const tip=tile.locator('.hover-description');
  await expect(tip).toBeVisible();
  // THE TIP IGNORES THE POINTER, and elementFromPoint skips what does; made to answer it here only.
  await tip.evaluate(el=>{el.style.pointerEvents='auto';});
  const [box,library]=await Promise.all([tip.boundingBox(),page.locator('#node-library').boundingBox()]);
  expect(box.x).toBeGreaterThanOrEqual(library.x-1);
  expect(box.x+box.width).toBeLessThanOrEqual(library.x+library.width+1);
  for(const [fx,fy] of [[.2,.5],[.5,.5],[.8,.5],[.5,.85]]){
    const onTop=await page.evaluate(([x,y])=>{const el=document.elementFromPoint(x,y);return !!el?.closest('.hover-description');},
      [box.x+box.width*fx,box.y+box.height*fy]);
    expect(onTop,`the tip is on top at ${fx},${fy}`).toBe(true);
  }
});
