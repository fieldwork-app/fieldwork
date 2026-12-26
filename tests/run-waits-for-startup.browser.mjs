import {test,expect} from './fixtures.mjs';

// A PRESS OF RUN BEFORE STARTUP WAS OVER WENT NOWHERE. The button is in the page's markup, so it could be pressed
// before the module bound its handler or restored the stored payloads, and the press was lost without a word: WebKit
// verify, 2026-12-26, twice in two runs (layer-marks, then interactive-any-map), each left at "Ready to run". The
// button now says it cannot be pressed until the page marks itself ready, and a test's click waits for it.
test('Run cannot be pressed before startup is over, and can be after',async({page})=>{
  await page.addInitScript(()=>{
    window.pressableEarly=false;
    const look=()=>{const b=document.querySelector('#run-button');
      if(b&&!b.disabled&&!document.documentElement.dataset.ready)window.pressableEarly=true;};
    new MutationObserver(look).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','data-ready']});
    document.addEventListener('DOMContentLoaded',look);
  });
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  expect(await page.evaluate(()=>window.pressableEarly)).toBe(false);
  await expect(page.locator('#run-button')).toBeEnabled();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});
});
