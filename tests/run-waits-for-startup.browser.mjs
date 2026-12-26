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

// THE VIEW TABS, THE SAME WAY (WebKit verify, 2026-12-26, run 51956885120): project-view pressed Project straight after a
// reload, before the tabs' handler was bound, and the view never opened. Each tab now waits as Run does.
test('the view tabs cannot be pressed before startup is over, and switch the view after',async({page})=>{
  await page.addInitScript(()=>{
    window.tabsEarly=[];
    const look=()=>{if(document.documentElement.dataset.ready)return;
      for(const b of document.querySelectorAll('[data-view]'))if(!b.disabled&&!window.tabsEarly.includes(b.dataset.view))window.tabsEarly.push(b.dataset.view);};
    new MutationObserver(look).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','data-ready']});
    document.addEventListener('DOMContentLoaded',look);
  });
  await page.goto('/?example=hagelloch');
  await page.waitForSelector('html[data-ready]');
  expect(await page.evaluate(()=>window.tabsEarly)).toEqual([]);
  await page.locator('[data-view="project"]').click();
  await expect(page.locator('#project-tab-this-button')).toBeVisible();
});
