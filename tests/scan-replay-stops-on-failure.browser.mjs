import {test,expect} from './fixtures.mjs';

/** A REPLAY STOPS WHOLE (worker-7, the independent review of 2026-12-02): the replay deals its days out to one worker per
 *  core; when one failed, the run said so and the others went on scanning, each with its own copy of the cases, until
 *  they finished. Here the first replay worker is made to fail, and none may be left running once the run has said so. */
test('when one replay worker fails, the others are stopped',async({page})=>{
  test.setTimeout(300_000);
  await page.addInitScript(()=>{
    const Native=window.Worker;let live=0;window.__scanLive=()=>live;
    window.Worker=class extends Native{
      constructor(url,options){super(url,options);
        this.counted=String(url).includes('space-time-scan-worker');if(!this.counted)return;
        live++;
      }
      // The replay's first share of days fails once it is under way.
      postMessage(message,...rest){super.postMessage(message,...rest);
        if(this.counted&&message?.days&&!window.__failed){window.__failed=true;
          setTimeout(()=>this.onerror?.(new ErrorEvent('error',{message:'A replay worker failed (made to, by the test).'})),200);}}
      terminate(){if(this.counted&&!this.ended){this.ended=true;live--;}super.terminate();}
    };
  });
  await page.goto('/?example=hagelloch-cluster');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).not.toContainText('Running',{timeout:240_000});
  await expect(page.locator('body')).toContainText('made to, by the test');
  expect(await page.evaluate(()=>window.__scanLive()),'scan workers still running').toBe(0);
});
