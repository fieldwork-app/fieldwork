import {test, expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

test.use({openingDialog: true});

test('launches Welcome on first visit, persists dismissal, and opens What changed on version update', async ({page}) => {
  const errors = collectPageErrors(page);

  // 1. First-time URL load (empty localStorage) opens Welcome automatically
  await page.goto('/');
  await page.waitForSelector('html[data-ready="true"]');
  const dialog = page.locator('#opening-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-opening-mode', 'first');
  await expect(dialog.locator('.od-eyebrow')).toContainText('PROTOTYPE');
  await expect(dialog.locator('#opening-dialog-title')).toHaveText('Welcome to Fieldwork');
  await expect(dialog.locator('.od-lead')).toHaveText('Your practice and learning laboratory for your field workflows.');
  await expect(dialog.locator('.od-pillar')).toHaveCount(3);
  await expect(dialog.locator('.od-pillar').nth(0)).toContainText('Runs on this browser');
  await expect(dialog.locator('.od-pillar').nth(1)).toContainText('Compose your problem-solving steps on the canvas');
  await expect(dialog.locator('.od-pillar').nth(2)).toContainText('Share learning with your co-workers');
  await expect(dialog.locator('.od-banner-svg')).toBeVisible();
  await expect(dialog.locator('.od-mark-dot')).toHaveCount(5);
  await expect(dialog.locator('.od-satellite')).toHaveCount(2);
  await expect(dialog.locator('.od-car').first()).toBeAttached();
  await expect(dialog.locator('.od-walker')).toHaveCount(4);

  // Dismissing records the current version so a reload stays clear
  await dialog.locator('#od-continue').click();
  await expect(dialog).toHaveCount(0);
  const seen = await page.evaluate(() => localStorage.getItem('fieldwork-seen-version-v1'));
  expect(seen).toBeTruthy();

  await page.reload();
  await page.waitForSelector('html[data-ready="true"]');
  await expect(page.locator('#opening-dialog')).toHaveCount(0);

  // 2. Simulating a newly loaded update (older seen version in storage) opens What changed
  await page.evaluate(() => localStorage.setItem('fieldwork-seen-version-v1', '0.230.0'));
  await page.reload();
  await page.waitForSelector('html[data-ready="true"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-opening-mode', 'update');
  await expect(dialog.locator('#opening-dialog-title')).toHaveText('What changed in Fieldwork');
  await expect(dialog.locator('.od-pill-accent')).toContainText('v0.230.0 →');
  await expect(dialog.locator('.od-pill-accent')).toContainText('PROTOTYPE');
  // WHAT CHANGED SAYS WHAT THE RELEASE HAS, and is never blank. A section with bullets gives the highlights; the
  // version a batch has just opened has none yet, and then the fallback sentence stands in its place. Asserting a
  // highlight outright failed on every version bump, where the new section is empty by definition and the dialog was
  // behaving correctly (found on opening 0.236, 2026-12-22). `extractUpdateHighlights` holds the parsing itself,
  // including the empty section, in tests/opening-dialog.test.mjs.
  const highlights=dialog.locator('.od-update-item');
  const fallback=dialog.locator('.od-fallback');
  await expect(highlights.or(fallback).first()).toBeVisible();
  if(await highlights.count()){
    await expect(highlights.first()).toBeVisible();
    await expect(dialog.locator('.od-lead')).toContainText('Highlights in this release:');
    await expect(fallback).toHaveCount(0);
  }else{
    await expect(fallback).toContainText('is ready in this browser');
    await expect(dialog.locator('.od-lead')).not.toContainText('Highlights in this release:');
  }

  // Full release notes hands off cleanly to #changelog-dialog
  await dialog.locator('#od-changelog').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#changelog-dialog')).toBeVisible();
  await page.locator('#changelog-close').click();

  expect(errors).toEqual([]);
});

test('supports Open worked example, ?welcome=1 replay, Help replay, dark theme, and reduced motion', async ({page}) => {
  const errors = collectPageErrors(page);
  await page.emulateMedia({reducedMotion: 'reduce'});

  await page.goto('/?welcome=1');
  await page.waitForSelector('html[data-ready="true"]');
  const dialog = page.locator('#opening-dialog');
  await expect(dialog).toBeVisible();

  // Open worked example switches directly to Project -> Worked examples
  await dialog.locator('#od-examples').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#project-tab-examples')).toBeVisible();

  // Dark theme + replay from Help dialog
  await page.locator('#theme-select').selectOption('dark');
  await page.locator('#help-button').click();
  await expect(page.locator('#help-dialog')).toBeVisible();
  await page.locator('#replay-opening').click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.od-moon')).toHaveCount(1);
  await expect(dialog.locator('.od-satellite-night')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  expect(errors).toEqual([]);
});
