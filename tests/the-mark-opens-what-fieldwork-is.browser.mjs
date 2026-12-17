import {test, expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

test.use({openingDialog: true});

/** THE MARK OPENS THE OPENING DIALOG, 2026-12-17 (the practitioner: "when we click it launches the launch dialog with
 *  animated header"). It used to be `<a href="./">`, so a click navigated and the application restarted. The mark is
 *  now a button, because a link that does not navigate lies to a keyboard and a screen reader.
 *
 *  NOT because a reload lost the canvas: that was asserted here first and then measured, and it is false. A node added
 *  to a blank canvas is still there after a reload, because the workflow is kept in this browser and read back on
 *  load. A reload loses the undo stack and the run held in memory, and it is a restart where a dialog was wanted.
 *
 *  What a reader loses is the way home by clicking the mark, and the dialog's own Open examples and New project
 *  replace it -- neither of which loses work either. */
test('clicking the mark opens the animated opening dialog, and does not reload the page', async ({page}) => {
  const errors = collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready="true"]');

  // Past the first-visit dialog, so what the mark opens is the mark's doing and not the visit's.
  const dialog = page.locator('#opening-dialog');
  if (await dialog.count()) {
    await dialog.locator('#od-continue').click();
    await expect(dialog).toHaveCount(0);
  }

  // A mark that navigates cannot be told from one that opens a dialog unless the page is marked first.
  await page.evaluate(() => {document.documentElement.dataset.notReloaded = 'yes';});

  const mark = page.locator('button.brand');
  await expect(mark).toHaveCount(1);
  await expect(page.locator('a.brand')).toHaveCount(0);
  await mark.click();

  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-opening-mode', 'first');
  await expect(dialog.locator('#opening-dialog-title')).toHaveText('Welcome to Fieldwork');
  // The animated header, which is the half the practitioner asked for by name.
  await expect(dialog.locator('.od-banner-svg')).toBeVisible();
  await expect(dialog.locator('.od-mark-dot')).toHaveCount(5);

  // The page is the one we started on: nothing reloaded.
  await expect(page.locator('html')).toHaveAttribute('data-not-reloaded', 'yes');
  expect(new URL(page.url()).searchParams.get('example')).toBe('blank');

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-not-reloaded', 'yes');
  expect(errors).toEqual([]);
});
