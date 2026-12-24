import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';

// cfg-1 (0.237): THE PREVIEW BESIDE THE SETTINGS, WHEREVER A DIALOG HAS ONE. Five dialogs drew it beside; in the rest it
// came after every setting, 360 to 1,775 px down a 900 px window, with the dialog's right half empty beside the
// settings: comparing a setting with what it does meant scrolling between them (previews-beside-not-below). Measured
// as drawn, never by a class: Map's dialog had its own grid, and a class can be present on a layout that is not.
test.use({serviceWorkers:'block'});

async function eachDialog(page,example,width,check){
  await page.setViewportSize({width,height:900});
  await page.goto('/?example='+example);await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  const seen=[];
  for(const id of await page.locator('.react-flow__node').evaluateAll(n=>n.map(e=>e.dataset.id))){
    await page.locator(`.react-flow__node[data-id="${id}"]`).click({force:true});
    const configure=page.locator('#configure-step');
    if(!await configure.isVisible())continue;
    await configure.click();
    const dialog=page.locator('dialog.config-dialog[open]');
    if(!await dialog.isVisible({timeout:3000}).catch(()=>false)){await page.keyboard.press('Escape');continue;}
    await page.waitForTimeout(200);
    const drawn=await dialog.evaluate(d=>{const box=s=>{const e=d.querySelector(`[data-config-section="${s}"]`);if(!e)return null;
      const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};};
      return {dialog:d.id,settings:box('settings'),preview:box('preview'),split:!!d.querySelector('.config-beside')};});
    seen.push(drawn.dialog);check(id,drawn);
    await page.keyboard.press('Escape');
    if(await dialog.isVisible().catch(()=>false))await page.locator('#config-discard').click();
    await expect(dialog).toHaveCount(0);
  }
  return seen;
}

const beside=(id,d)=>{
  if(!d.preview){assert.equal(d.split,false,`${id} (${d.dialog}): no preview, so one column`);return;}
  assert.ok(d.settings,`${id} (${d.dialog}): has settings`);
  assert.ok(d.preview.left>=d.settings.right-1,`${id} (${d.dialog}): the preview is beside the settings (${Math.round(d.preview.left)} against ${Math.round(d.settings.right)})`);
  // LEVEL WITH THE SETTINGS AND IN THE WINDOW: a short dialog is centred, so its preview can start well down the page.
  assert.ok(Math.abs(d.preview.top-d.settings.top)<40&&d.preview.top<800,`${id} (${d.dialog}): the preview starts at ${Math.round(d.preview.top)} px, the settings at ${Math.round(d.settings.top)}`);
};
const stacked=(id,d)=>{
  if(!d.preview||!d.settings)return;
  assert.ok(d.preview.top>=d.settings.bottom-1,`${id} (${d.dialog}): a narrow window stacks the preview below the settings`);
};

for(const example of ['hagelloch','snow-geoprivacy','snow-isochrone'])
  test(`${example}: every preview is drawn beside its settings, and below them in a narrow window`,async({page})=>{
    test.setTimeout(240000);
    const wide=await eachDialog(page,example,1280,beside);
    assert.ok(wide.length>=5,`${example}: ${wide.length} dialogs opened`);
    await eachDialog(page,example,820,stacked);
  });
