import {test,expect} from './fixtures.mjs';

// "Can the workflow be imported as a template to be filled up?" -- 2026-10-21, with a North Kivu
// workflow built and an Ituri one to build.
test('a workflow can be taken as a template, and the original is untouched',async({page})=>{
  await page.goto('/?example=blank');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  // READY BEFORE THE FIRST CLICK (verify 51889220137, WebKit, 2026-12-25): New project was clicked before the page was
  // ready, and its dialog's name field never came.
  await page.waitForSelector('html[data-ready]');

  // A project with one workflow that has something to copy.
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Facilities and Networks');
  await page.locator('#project-subject-input').fill('Health facilities by province');
  await page.locator('#project-dialog button[type="submit"], #project-create').first().click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="study_area"]').click();
  await page.locator('#node-library [data-add="clip_points_to_area"]').click();
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(before.nodes).toHaveLength(2);

  // Take it as a template. The picker lists the workflows that have something to copy.
  await page.locator('#add-workflow').click();
  const picker=page.locator('#workflow-template');
  await expect(picker).toBeVisible();
  // Every workflow on this device that has something to copy, plus the placeholder.
  await expect(picker.locator('option')).not.toHaveCount(1);
  // GROUPED BY PROJECT, THIS ONE FIRST (the practitioner, 2026-11-18: "there has to be way to know which project a
  // workflow belongs to"): the project's own workflow is under "This project", ahead of any other group.
  const groups=await picker.locator('optgroup').evaluateAll(g=>g.map(x=>x.label));
  expect(groups[0]).toBe('This project: Facilities and Networks');
  await expect(picker.locator('optgroup').first().locator(`option[value="${before.workflowKey}"]`)).toHaveCount(1);
  await picker.selectOption(before.workflowKey);

  // The same widgets and wiring, in the empty canvas that was waiting for them. Until 2026-10-21
  // this minted a THIRD workflow named after the source and left the empty one beside it, which
  // is not what was asked: "can I import the North Kivu workflow into this blank one?"
  await expect(page.locator('#workflow-state')).toBeVisible();
  const made=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(made.nodes.map(n=>n.type).sort()).toEqual(['clip_points_to_area','study_area']);
  expect(made.workflowKey).not.toBe(before.workflowKey);
  // The canvas keeps the name it was given for its own question; the source's name is not imposed
  // on the province it is about to be filled for.
  expect(made.name).toBe('Facilities and Networks · question 2');
  // And no extra row was created for it.
  expect(await page.locator('#workflow-select option').count()).toBe(2);

  // And the workflow it was taken from is still there, unchanged.
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}'));
  expect(saved[before.workflowKey].nodes).toHaveLength(2);
  expect(saved[before.workflowKey].name).toBe(before.name);
});
