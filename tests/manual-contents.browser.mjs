import {test,expect} from './fixtures.mjs';

/** A MANUAL PAGE'S CONTENTS (the practitioner, 2026-11-28: "Our Credentials Manual is now a long scroll. Let's add a
 *  side panel or top level menu as I anticipate our credentials manual will easily get long from API connections.").
 *  Beside the page in the manual window, above it in the narrower detached panel; each entry goes to its section. */
const open=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#credentials-button').click();
  await page.locator('#credential-manual').click();
};
const inView=(container,target)=>Promise.all([container.boundingBox(),target.boundingBox()])
  .then(([c,t])=>t.y>=c.y-1&&t.y<c.y+c.height);

test('the manual window lists a long page\'s sections beside it, and each goes to its section',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await open(page);
  const manual=page.locator('#manual-dialog');
  const contents=manual.locator('.manual-contents');
  await expect(contents).toBeVisible();
  await expect(contents).toContainText('Make an OpenAlex API key');
  await expect(contents).toContainText('Fill in the form for a Semantic Scholar key');
  // BESIDE THE TEXT, not above it, where there is room.
  const [nav,body]=await Promise.all([contents.boundingBox(),manual.locator('.manual-body').boundingBox()]);
  expect(nav.x+nav.width).toBeLessThanOrEqual(body.x+1);
  expect(parseFloat(await contents.locator('a').first().evaluate(a=>getComputedStyle(a).fontSize))).toBeGreaterThanOrEqual(14);
  const heading=manual.locator('.manual-body h3',{hasText:'Make an OpenAlex API key'});
  expect(await inView(manual,heading)).toBe(false);
  await contents.getByRole('link',{name:'Make an OpenAlex API key'}).click();
  await expect.poll(()=>inView(manual,heading)).toBe(true);
  // And it stays in reach while the page is read.
  await expect(contents).toBeInViewport();
});

test('detached, the contents are a menu above the page',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await open(page);
  await page.locator('#manual-detach-page').click();
  const panel=page.locator('#widget-manual-float');
  const contents=panel.locator('.manual-contents');
  await expect(contents).toBeVisible();
  const [nav,body]=await Promise.all([contents.boundingBox(),panel.locator('.manual-body').boundingBox()]);
  expect(nav.y+nav.height).toBeLessThanOrEqual(body.y+1);
  const heading=panel.locator('.manual-body h3',{hasText:'Fill in the form for an OpenAlex key'});
  await contents.locator('summary').click();
  await contents.getByRole('link',{name:'Fill in the form for an OpenAlex key'}).click();
  await expect.poll(()=>inView(panel.locator('.manual-float-body'),heading)).toBe(true);
});
