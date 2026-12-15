import {test,expect} from './fixtures.mjs';

// A NAME LONGER THAN 80 CHARACTERS IS KEPT WHOLE (the practitioner, 2026-12-15: "We can add ... at 80 characters").
// The field cut a name at 80 without saying so; the sea-level example's eighth question lost its question mark that way.
// Now the name is kept whole and shown to 80 with an ellipsis, the whole name on hover.
const LONG='How does the projected rise at Manila grow, decade by decade, under each scenario, to 2150?';

test('a long workflow name is kept whole and shown with an ellipsis at 80 characters',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Sea level in the Philippines');
  await page.locator('#project-adopt-current').check();
  await page.locator('#project-create').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#workflow-name-edit').fill(LONG);await page.locator('#project-apply').click();
  await expect(page.locator('#workflow-name-edit')).toHaveValue(LONG);
  const option=page.locator('#workflow-select option:checked');
  // The list shows the label, cut at 80; the option's text and its tooltip are the whole name.
  await expect(option).toHaveAttribute('label',/…$/);
  expect([...(await option.getAttribute('label'))].length).toBeLessThanOrEqual(80);
  await expect(option).toHaveText(LONG);
  await expect(option).toHaveAttribute('title',LONG);
  await expect(page.locator('#project-title')).toHaveText(/…$/);
  await expect(page.locator('#project-title')).toHaveAttribute('title',LONG);
  // Renamed from the heading, a long name is kept whole there too.
  const LONGER=LONG.replace('?',', and how wide is its likely range?');
  await page.locator('#project-title').click();
  await page.locator('#project-title input').fill(LONGER);await page.locator('#project-title input').press('Enter');
  await expect(page.locator('#project-title')).toHaveAttribute('title',LONGER);
});
