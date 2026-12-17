import {test,expect} from './fixtures.mjs';

/** THE ONE CONTROL A PERSON REACHES FOR WHEN THE CANVAS IS TOO SMALL TO READ (the practitioner, 2026-12-16, with a
 *  photograph of it at the foot of the canvas: *"Also minor UI update for 0.233 keep that zoom and layout control
 *  floating so it does not disappear."*).
 *
 *  Measured before the fix, in Chromium: the control's bottom sits 973 px down the page whatever the window is,
 *  because `.canvas-footer` is pinned to the bottom of `.canvas-view` and the studio is taller than any ordinary
 *  laptop screen. At 1440 x 900 that is 73 px below the fold; at 1280 x 720, 253 px below. So the control was
 *  reachable only by scrolling, and browser zoom — which the practitioner reads at — makes it worse.
 *
 *  Three sizes, because one size proves only itself. The assertion is the same each time: while any of the canvas is
 *  in view, the control is too, without scrolling. */
const SIZES=[{width:1440,height:900},{width:1440,height:800},{width:1280,height:720}];

for(const size of SIZES){
  test(`the zoom and layout control is in view at ${size.width} by ${size.height}, without scrolling`,async({page})=>{
    await page.setViewportSize(size);
    await page.goto('/?example=blank');
    await expect(page.locator('#workflow-state')).toBeVisible({timeout:45000});
    await page.locator('[data-view="workflow"]').click();

    const controls=page.locator('.zoom-controls');
    await expect(controls).toBeVisible();

    const seen=await page.evaluate(()=>{
      const el=document.querySelector('.zoom-controls');
      const canvas=document.querySelector('.canvas-view');
      const c=el.getBoundingClientRect(),v=canvas.getBoundingClientRect();
      return {scrollY:window.scrollY,height:window.innerHeight,
        top:c.top,bottom:c.bottom,left:c.left,width:c.width,
        canvasTop:v.top,canvasBottom:v.bottom};
    });

    // Nothing has scrolled: this is what a person sees when the page opens.
    expect(seen.scrollY).toBe(0);
    // Some of the canvas is in view, or the control has nothing to belong to and the test proves nothing.
    expect(seen.canvasTop).toBeLessThan(seen.height);
    // The control is whole, inside the window.
    expect(seen.top).toBeGreaterThanOrEqual(0);
    expect(seen.bottom).toBeLessThanOrEqual(seen.height);
    // And it is a control a person can hit, not a sliver.
    expect(seen.width).toBeGreaterThan(80);
    expect(seen.left).toBeGreaterThanOrEqual(0);
  });
}

/** AND IT DOES NOT FOLLOW THE PAGE AROUND. Pinning the control to the window would leave it floating over the results
 *  panel, or over the page footer, once the canvas has scrolled past. It belongs to the canvas: when the canvas is
 *  gone from view, so is the control. */
test('the control stays with the canvas rather than floating over the rest of the page',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/?example=blank');
  await expect(page.locator('#workflow-state')).toBeVisible({timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.zoom-controls')).toBeVisible();

  const scrolled=await page.evaluate(async()=>{
    window.scrollTo(0,document.body.scrollHeight);
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const c=document.querySelector('.zoom-controls').getBoundingClientRect();
    const v=document.querySelector('.canvas-view').getBoundingClientRect();
    return {controlTop:c.top,controlBottom:c.bottom,canvasBottom:v.bottom,height:window.innerHeight};
  });

  // Wherever the canvas's bottom has gone, the control has not come loose from it.
  expect(scrolled.controlBottom).toBeLessThanOrEqual(Math.max(scrolled.canvasBottom,0)+1);
});
