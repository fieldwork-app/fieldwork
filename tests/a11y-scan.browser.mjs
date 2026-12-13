import {test,expect} from './fixtures.mjs';
import {scanner as scannerOf,report as reportOf,scanInspectors} from './a11y-scanner.mjs';

/** SECTION 508 AUDIT, THE AUTOMATED FLOOR (docs/audits/section-508-audit.md, 2026-11-16). axe-core against WCAG 2.0 A
 *  and AA, which Section 508 incorporates: every view and the main dialogs in both themes; then, in worked examples that
 *  between them hold maps, charts, tables and the data widgets, every widget's Inspector, every dialog an Inspector's
 *  buttons open, the Results and the note dialog. Writes test-results/a11y-scan.json; fails on any violation. */
test.use({serviceWorkers:'block'});
test.setTimeout(900000);

const VIEWS=['workflow','results','project','notes','manual','widgets','rules'];
const DIALOGS=[
  {name:'Help',open:page=>page.locator('#help-button').click()},
  {name:'Identity',open:page=>page.locator('#identity-button').click()},
  {name:'Credentials',open:page=>page.locator('#credentials-button').click()},
];
const EXAMPLES=['snow-isochrone','hagelloch','snow-voronoi','snow-curve','hagelloch-cluster','oswego-1940'];
const found=[];
const scanner=(page,info,aaa=false)=>scannerOf(page,info,found,aaa);
const report=(info,name)=>reportOf(info,found,name);

test('every view and the main dialogs, both themes, against WCAG 2.0 A and AA',async({page},info)=>{
  const scan=scanner(page,info);
  for(const theme of ['light','dark']){
    await page.emulateMedia({colorScheme:theme});
    await page.goto('/');await page.evaluate(()=>localStorage.clear());
    await page.goto('/?example=snow-isochrone');
    await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
    for(const view of VIEWS){
      const tab=page.locator(`[data-view="${view}"]`).first();
      if(!await tab.isVisible())continue;
      await tab.click();
      await page.waitForTimeout(400);
      await scan(`view:${view}`,theme);
    }
    await page.locator('[data-view="project"]').first().click();
    for(const tab of ['#project-new','#project-tab-examples-button']){
      await page.locator(tab).click();await scan(`project tab:${tab}`,theme);
    }
    for(const d of DIALOGS){
      await d.open(page);await page.waitForTimeout(300);
      await scan(`dialog:${d.name}`,theme,'dialog[open]');
      await page.keyboard.press('Escape');await page.waitForTimeout(200);
    }
  }
  expect(report(info,'views')).toEqual([]);
});

/** THE HIGH-CONTRAST THEME (2026-11-26; TODO, Comprehensibility 0a): every view and the main dialogs, chosen in the
 *  theme menu, against WCAG 2.0 A and AA and against AAA's 7:1 for text. */
test('every view and the main dialogs in high contrast, against AA and against 7:1',async({page},info)=>{
  for(const aaa of [false,true]){
    const scan=scanner(page,info,aaa),theme=aaa?'contrast (7:1)':'contrast';
    await page.goto('/');await page.evaluate(()=>{localStorage.clear();localStorage.setItem('fieldwork.theme.v1','contrast');});
    await page.goto('/?example=snow-isochrone');
    await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
    await expect(page.locator('html')).toHaveAttribute('data-theme','contrast');
    for(const view of VIEWS){
      const tab=page.locator(`[data-view="${view}"]`).first();
      if(!await tab.isVisible())continue;
      await tab.click();await page.waitForTimeout(400);
      await scan(`view:${view}`,theme);
    }
    await page.locator('[data-view="project"]').first().click();
    for(const tab of ['#project-new','#project-tab-examples-button']){await page.locator(tab).click();await scan(`project tab:${tab}`,theme);}
    for(const d of DIALOGS){
      await d.open(page);await page.waitForTimeout(300);
      await scan(`dialog:${d.name}`,theme,'dialog[open]');
      await page.keyboard.press('Escape');await page.waitForTimeout(200);
    }
  }
  expect(report(info,'contrast')).toEqual([]);
});

// A worked example's write-up is read-only; the note dialog is scanned in a project of the practitioner's own.
test('the note dialog, both themes',async({page},info)=>{
  const scan=scanner(page,info);
  for(const theme of ['light','dark']){
    await page.emulateMedia({colorScheme:theme});
    await page.goto('/');await page.evaluate(()=>localStorage.clear());
    await page.goto('/?example=blank');
    await page.locator('[data-view="project"]').click();
    await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
    await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:20000});
    await page.locator('[data-view="notes"]').click();
    await page.locator('.notes-part[data-section="Results"] [data-add-note]').first().click();
    await expect(page.locator('#note-dialog')).toBeVisible();
    await scan('dialog:note',theme,'dialog[open]');
    await page.keyboard.press('Escape');
  }
  expect(report(info,'note')).toEqual([]);
});

/** CHROMIUM ONLY (2026-11-16): axe reads the page's markup, which both engines are given alike, and the six examples cost
 *  WebKit about 4.5 minutes, enough to stop CI's WebKit run at its 75-minute limit. WebKit still scans the views and dialogs. */
for(const example of EXAMPLES)test(`${example}: each widget's Inspector, the dialogs it opens, and the Results`,async({page,browserName},info)=>{
  test.skip(browserName==='webkit','Inspector markup is scanned on Chromium; WebKit runs out of CI time');
  for(const theme of example==='snow-isochrone'?['light','dark','contrast']:['light']){
    // High contrast is chosen in the menu, and held to 7:1 (2026-11-26).
    const scan=scanner(page,info,theme==='contrast');
    await page.emulateMedia({colorScheme:theme==='dark'?'dark':'light'});
    await page.goto('/');await page.evaluate(t=>{localStorage.clear();if(t==='contrast')localStorage.setItem('fieldwork.theme.v1','contrast');},theme);
    await page.goto(`/?example=${example}`);
    await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
    await expect(page.locator('#workflow-state')).toContainText(/Run complete|Not ready|Ready/,{timeout:180000});
    await page.locator('[data-view="workflow"]').first().click();
    const ids=await page.locator('.react-flow__node').evaluateAll(ns=>ns.map(n=>n.dataset.id));
    const {skipped}=await scanInspectors(page,scan,{ids,label:example,theme});
    if(skipped.length)console.log(`A11Y ${example}: not reached after the workflow re-rendered: ${skipped.join(', ')}`);
    await page.locator('[data-view="results"]').first().click();await page.waitForTimeout(800);
    await scan(`${example} view:results`,theme);
  }
  expect(report(info,example)).toEqual([]);
});
