import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A RELOAD SHOWS THE LAST RUN (0.213; the practitioner's choice of 2026-12-03, "Keep last results"). Reloading the
 *  open-access example ran it again, to show results the page had already shown, and Chrome called the tab unresponsive.
 *  The run is kept on the device: an unchanged workflow shows it on reload without running, and a changed one runs. */
test('opening runs nothing; an unchanged workflow shows its kept run on reload, a changed one waits for Run',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  // NONE OF THE APPLICATION'S FILES ABORTED (0.236 item 1, 2026-12-22): the page this test returns to after forgetting
  // its datasets had a batch of its imports fail with ERR_ABORTED in 27 of 38 runs (Chromium commit bba627ef, crbug
  // 587018903: a response carrying V8's cached metadata failed after its body arrived). index.html's one reload
  // recovered the start, so the test passed; it now fails on the abort itself.
  const aborted=[];
  page.on('requestfailed',r=>{if(new URL(r.url()).pathname.startsWith('/build/')&&r.failure()?.errorText==='net::ERR_ABORTED')aborted.push(new URL(r.url()).pathname);});
  // Every state the run line passes through, from page start: a run shows "Running".
  await page.addInitScript(()=>{
    window.__states=[];
    new MutationObserver(()=>{const s=document.querySelector('#workflow-state')?.textContent;
      if(s&&window.__states.at(-1)!==s)window.__states.push(s);})
      .observe(document,{subtree:true,childList:true,characterData:true});
  });
  await page.goto('/');await page.waitForSelector('html[data-ready]');await page.evaluate(()=>localStorage.clear());
  // OPENING RUNS NOTHING (the practitioner, 2026-12-03: "We should probably not make workflows run automatically on
  // project loading."): an example opened for the first time waits for Run.
  await page.goto('/?example=snow-deaths');await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(1500);
  await expect(page.locator('#workflow-state')).toHaveText('Ready to run');
  expect(await page.evaluate(()=>window.__states.filter(s=>s.startsWith('Running')))).toEqual([]);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  const outputs=await page.locator('[data-output]').count();
  // The kept run is written after the results are on screen.
  await page.waitForTimeout(1500);

  for(const path of ['/?example=snow-deaths','/']){
    await page.goto(path);await page.waitForSelector('html[data-ready]');
    await expect(page.locator('#run-summary')).toContainText('kept from the run of',{timeout:30000});
    await expect(page.locator('#workflow-state')).toContainText('Run complete');
    expect(await page.evaluate(()=>window.__states.filter(s=>s.startsWith('Running')))).toEqual([]);
    expect(await page.locator('[data-output]').count()).toBe(outputs);
    await page.locator('[data-view="results"]').click();
    await page.locator('[data-output="spot-map"]').click();
    await expect(page.locator('#map .location[data-layer="pumps"]')).toHaveCount(8,{timeout:20000});
    await page.locator('[data-view="workflow"]').click();
  }

  // A step's setting changed where the workflow is kept: the reload runs it.
  await page.evaluate(()=>{for(const key of Object.keys(localStorage)){
    let value;try{value=JSON.parse(localStorage.getItem(key));}catch{continue;}
    const relabel=w=>{const node=w?.nodes?.find?.(n=>n.id==='spot-map');if(node){node.params.label='Deaths and pumps, relabelled';return true;}return false;};
    if(relabel(value)||Object.values(value&&typeof value==='object'?value:{}).filter(relabel).length)localStorage.setItem(key,JSON.stringify(value));}});
  // A changed workflow's kept run is not shown, and nothing runs until Run is pressed.
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(1500);
  await expect(page.locator('#workflow-state')).toHaveText('Ready to run');
  await expect(page.locator('#run-summary')).not.toContainText('kept from the run of');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});

  // Forgetting the downloaded data forgets the runs computed from it.
  await page.waitForTimeout(1500);
  const kept=()=>page.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open('fieldwork-runs',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('runs');
    r.onsuccess=()=>{const db=r.result,c=db.transaction('runs').objectStore('runs').count();c.onsuccess=()=>{db.close();resolve(c.result);};};}));
  expect(await kept()).toBeGreaterThan(0);
  await page.goto('/?forget-datasets');
  // Read as the page it returns to begins, before it could run anything and keep that.
  await page.waitForURL(url=>!url.search.includes('forget'),{waitUntil:'commit',timeout:30000});
  expect(await kept()).toBe(0);
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(1500);
  await expect(page.locator('#run-summary')).not.toContainText('kept from the run of');
  // A MAP TILE CUT OFF BY THIS TEST'S NEXT NAVIGATION, which WebKit reports as a page error (as outputs.browser.mjs sets
  // aside offline): only cross-origin tile requests in that wording; anything else still fails the test.
  const TILE_CANCELLED=/^\/(?:tile\.openstreetmap\.org|[a-z]\.tile\.openstreetmap\.org|basemaps\.cartocdn\.com)\/\d+\/\d+\/\d+\.png due to access control checks\.$/;
  expect(errors.filter(e=>!TILE_CANCELLED.test(e))).toEqual([]);
  expect(aborted,'the application\u2019s files that were aborted').toEqual([]);
});
