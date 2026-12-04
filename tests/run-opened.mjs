import {expect} from '@playwright/test';

/** NOTHING RUNS WHEN A WORKFLOW OPENS (the practitioner, 2026-12-03: "We should probably not make workflows run
 *  automatically on project loading."). A test that needs the results presses Run, as a practitioner does, unless the
 *  workflow's last run is already shown. A kept run that arrives after the press stands aside for the run. */
export async function runOpened(page,{timeout=45000}={}){
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout});
  const state=page.locator('#workflow-state');
  if(!/Run complete/.test(await state.textContent()??''))await page.locator('#run-button').click({timeout});
  await expect(state).toContainText('Run complete',{timeout});
}

/** Press Run once the opened page is ready, without waiting for how it ends: for a test that expects the run to fail,
 *  to be stopped, or to be seen running. */
export async function pressRun(page,{timeout=45000}={}){
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout});
  await page.locator('#run-button').click({timeout});
}
