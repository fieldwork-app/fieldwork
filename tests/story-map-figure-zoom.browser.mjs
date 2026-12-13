import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {collectPageErrors} from './page-errors.mjs';

/** VIEW LARGER ON STORY MAP FIGURES (2026-12-13): the narrative column is ~340 px wide, so detailed diagrams and
 *  charts shrink to a small thumbnail. Clicking an image or pressing its accessible View larger button opens a native
 *  modal dialog with full caption, Actual size / Fit toggle, Escape closing only the dialog, and focus returning to the
 *  triggering button. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2014-west-africa-ebola-genomics/fieldwork-project.json.gz',import.meta.url);
const FALLBACK=new URL('../../example-2026-drc-street-networks/fieldwork-project.json.gz',import.meta.url);
const TARGET=existsSync(BUNDLE)?BUNDLE:FALLBACK;
const skip=existsSync(TARGET)?false:'Neither Ebola nor DRC worked example bundle is checked out beside this repository.';

test('clicking a Story Map diagram or pressing View larger opens a WCAG-clean zoom modal',async({page},testInfo)=>{
  test.skip(!!skip,skip);test.setTimeout(180000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(TARGET.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();

  const view=page.locator('#publication-view');
  const firstFig=view.locator('.story-explore-stop figure.notes-image.story-zoomable').first();
  await firstFig.scrollIntoViewIfNeeded();
  await expect(firstFig).toBeVisible({timeout:30000});

  const inlineImg=firstFig.locator('img');
  await expect.poll(async()=>(await inlineImg.boundingBox())?.width??0,{timeout:15000}).toBeGreaterThan(150);
  const inlineBox=await inlineImg.boundingBox();

  // 1. Clicking the thumbnail opens the enlarged modal dialog with caption.
  await inlineImg.click();
  const dlg=page.locator('dialog.story-zoom-dialog');
  await expect(dlg).toBeVisible();
  const modalImg=dlg.locator('.story-zoom-stage img');
  await expect(modalImg).toBeVisible();
  await expect.poll(async()=>(await modalImg.boundingBox())?.width??0,{timeout:15000}).toBeGreaterThan((inlineBox?.width??0)*1.5);
  await expect(dlg.locator('.story-zoom-caption')).toBeVisible();

  // 2. WCAG 2.0/2.1 A/AA axe-core scan while modal is open.
  const scan=await new AxeBuilder({page}).include('dialog.story-zoom-dialog').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations.map(v=>`${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);

  // 3. Actual size toggle switches between Fit and Actual size.
  const actual=dlg.locator('[data-story-zoom-actual]');
  await expect(actual).toHaveAttribute('aria-pressed','false');
  await actual.click();
  await expect(actual).toHaveAttribute('aria-pressed','true');
  await expect(dlg).toHaveClass(/is-actual/);
  await actual.click();
  await expect(actual).toHaveAttribute('aria-pressed','false');

  // 4. Escape closes ONLY the zoom dialog (Story Map stays visible) and returns focus to View larger.
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(view).toBeVisible();
  const enlarge=firstFig.locator('[data-story-enlarge]');
  if(testInfo.project.name==='chromium')await expect(enlarge).toBeFocused();
  await enlarge.focus();
  await page.keyboard.press('Enter');
  await expect(dlg).toBeVisible();
  await dlg.locator('[data-story-zoom-close]').click();
  await expect(dlg).toHaveCount(0);
  if(testInfo.project.name==='chromium')await expect(enlarge).toBeFocused();

  expect(errors).toEqual([]);
});
