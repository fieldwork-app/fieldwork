import {test,expect} from './fixtures.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {compareLevelWorkflow} from './compare-level-workflow.mjs';

/* AN IMPORT IS APPLIED BEFORE A RUN (0.218). rule-editor pressed Run the moment a file was chosen and ran the workflow
 * that was there before it: Verify on WebKit, 2026-12-06, read "Ready to run" 45 s later. The page now marks each import
 * it has applied, and a test waits for the mark. */
test('the page marks each import it has applied, and a run after it runs what was imported',async({page})=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  expect(await page.evaluate(()=>document.documentElement.dataset.imported??null)).toBeNull();
  await importWorkflow(page,compareLevelWorkflow(),'compare.json');
  await expect(page.locator('html')).toHaveAttribute('data-imported','1');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await importWorkflow(page,compareLevelWorkflow(),'again.json');
  await expect(page.locator('html')).toHaveAttribute('data-imported','2');
  // AND THE TOOLBAR SAYS SO (Gemini's review of PR #64, 2026-12-18). The import's own `change` redraws while the
  // previous run is still held, writing "Changed · rerun to update" from `dirty && result`; `discardPreviousRun` then
  // dropped the result and refreshed the Results panel alone, so the toolbar kept a sentence about a run that no
  // longer existed until the next thing the practitioner did. It is the SECOND import that shows it -- the first finds
  // no previous run to report -- and a test that waits for the state to settle after one waits for ever
  // (tests/polygon-map-inset.browser.mjs, the gate of 2026-12-18).
  await expect(page.locator('#workflow-state')).toHaveText('Ready to run');
});
