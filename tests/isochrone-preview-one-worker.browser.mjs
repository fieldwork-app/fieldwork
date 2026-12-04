import {test,expect} from './fixtures.mjs';
import {runOpened} from './run-opened.mjs';
test.use({serviceWorkers:'block'});

/** ONE PREVIEW AT A TIME (worker-6, the independent review of 2026-12-02): the isochrone dialog's Preview started a new
 *  worker, with its own copy of the network, on every change of a setting, and left the ones for settings since changed
 *  running. Now the one no longer wanted is stopped before the next starts. Counted here by the page's own workers. */
test('changing the isochrone\'s speed four times quickly runs one Preview worker at a time',async({page})=>{
  await page.addInitScript(()=>{
    const Native=window.Worker;let live=0;window.__isoLive=()=>live;window.__isoMost=0;
    window.Worker=class extends Native{
      constructor(url,options){super(url,options);this.counted=String(url).includes('catchment-worker');
        if(this.counted){live++;window.__isoMost=Math.max(window.__isoMost,live);}}
      terminate(){if(this.counted&&!this.ended){this.ended=true;live--;}super.terminate();}
    };
  });
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});
  const id=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='isochrone').id);
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator('#isochrone-dialog');
  await expect(d).toBeVisible();
  await expect(d.locator('[data-iso-preview="pending"]')).toHaveCount(0,{timeout:60000});
  await page.evaluate(()=>{window.__isoMost=window.__isoLive();});
  for(const speed of ['61','62','63','64']){
    const input=d.locator('#isochrone-speedMPerMin');
    await input.fill(speed);await input.dispatchEvent('change');
  }
  await expect(d.locator('[data-iso-preview="pending"]')).toHaveCount(0,{timeout:60000});
  expect(await page.evaluate(()=>window.__isoMost),'Preview workers alive at once').toBeLessThanOrEqual(1);
});

/** BACK TO AN ANSWER ALREADY HAD (Copilot on #20, 2026-12-04): returning to settings whose Preview was already
 *  computed showed the kept answer and left the Preview for the settings just left running, with its copy of the
 *  network, though nobody would read it. Returning stops it, at once. */
test('returning the isochrone\'s speed to a computed setting stops the Preview still running',async({page})=>{
  await page.addInitScript(()=>{
    const Native=window.Worker;let live=0;window.__isoLive=()=>live;
    window.Worker=class extends Native{
      constructor(url,options){super(url,options);this.counted=String(url).includes('catchment-worker');if(this.counted)live++;}
      terminate(){if(this.counted&&!this.ended){this.ended=true;live--;}super.terminate();}
    };
  });
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});
  const id=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='isochrone').id);
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator('#isochrone-dialog');
  await expect(d).toBeVisible();
  const input=d.locator('#isochrone-speedMPerMin');
  const set=async speed=>{await input.fill(speed);await input.dispatchEvent('change');};
  await set('62');
  await expect(d.locator('[data-iso-preview="pending"]')).toHaveCount(0,{timeout:60000});
  await set('63');
  expect(await page.evaluate(()=>window.__isoLive()),'the Preview for 63 is computing').toBe(1);
  await set('62');
  expect(await page.evaluate(()=>window.__isoLive()),'Preview workers left running after returning to 62').toBe(0);
});
