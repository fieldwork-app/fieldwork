import {test,expect} from './fixtures.mjs';

// SMALL ITEMS FROM THE INSPECTOR AND PALETTE AUDITS, in 0.220 (2026-12-07), each failing before its repair.
const blank=async page=>{await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();};

test('below 530 px the palette keeps its search box',async({page})=>{
  await page.setViewportSize({width:500,height:900});
  await blank(page);
  await expect(page.locator('#node-search')).toBeVisible();
});

test('a node\'s panel says Delete or Backspace removes it, in readable text',async({page})=>{
  await blank(page);
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node').last().click();
  const hint=page.locator('#inspector-content .inspector-hint');
  await expect(hint).toHaveText('Delete or Backspace removes it too. Undo brings it back.');
  expect(await hint.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
});

test('the palette marks the selected node\'s widget as a selected widget, not a primitive',async({page})=>{
  await blank(page);
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node').last().click();
  const said=await page.locator('#node-library .primitive-selected strong').evaluate(el=>getComputedStyle(el,'::after').content);
  expect(said).toBe('"Selected widget"');
});
