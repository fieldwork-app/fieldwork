import {test,expect} from './fixtures.mjs';
import {openMapFixture} from './map-fixture.mjs';
import {runOpened} from './run-opened.mjs';

// The practitioner, 2026-10-21: *"can we make the Results Panel a tab alongside Workflow, and N3
// Evidence ... It would be easier to see the whole workflow or the whole Result panel than to see
// half of each."* The split had a divider, a remembered height and an Expand button that toggled
// which half won -- three controls managing a compromise a tab removes.
test('project, workflow, results, N3 and notes are five tabs, and only one is on screen',async({page})=>{
  await page.goto('/?example=hagelloch');
  await runOpened(page,{timeout:45000});

  // In that order: build it, read it, then inspect how it was derived.
  // Project joined these on 2026-10-23, as experiment 131's route to the project level: the
  // practitioner's question that opened this test -- "can we make the Results Panel a tab
  // alongside Workflow, and N3" -- turned out to have a fourth answer.
  // Project comes FIRST, at the practitioner's direction on 2026-10-23: setting up precedes
  // analysing, and the order of the tabs should say so.
  // Notes joined them on 2026-10-29, at the practitioner's direction -- *"It should be a tab."*
  // It comes last because a write-up is what the rest is for: the stage after the evidence, not
  // a corner of the project record.
  // Manual joined them on 2026-11-04 (experiment 173), shown only for a worked example that publishes a manual, so
  // it is the sixth tab and hidden here.
  // Widgets joined them on 2026-11-14, beside Notes (the practitioner: "each project should name the widget and its
  // workflows in a tab beside notes, N3, results, workflow tabs").
  await expect(page.locator('[data-view]'))
    .toHaveText([/^Project/,/^Workflow/,/^Results/,/N3/,/^Notes/,/^Widgets/,/^Manual/]);
  await expect(page.locator('[data-view="manual"]')).toBeHidden();

  // A finished run does not move you: the canvas is still what is on screen, and the tab says
  // how many outputs are waiting -- read from the run rather than announced.
  await expect(page.locator('#workflow-view')).toBeVisible();
  await expect(page.locator('.results-panel')).toBeHidden();
  await expect(page.locator('#result-count')).toHaveText('4');

  const viewport=page.viewportSize().height;
  const whole=async locator=>(await locator.boundingBox()).height;
  const canvas=await whole(page.locator('#workflow-view'));
  expect(canvas).toBeGreaterThan(viewport*0.6);

  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#workflow-view')).toBeHidden();
  await expect(page.locator('[data-view="results"]')).toHaveAttribute('aria-selected','true');
  // The results get the room the canvas had, not what was left over.
  expect(await whole(page.locator('.results-panel'))).toBeGreaterThan(canvas-8);

  await page.locator('[data-view="rules"]').click();
  await expect(page.locator('#rules-view')).toBeVisible();
  await expect(page.locator('#workflow-view')).toBeHidden();
  await expect(page.locator('.results-panel')).toBeHidden();

  // The split's controls are gone with it: nothing to expand, and no divider to drag.
  await expect(page.locator('#expand-results')).toHaveCount(0);
  await expect(page.locator('#resize-results')).toHaveCount(0);
});


// "note how the map still does not use available real estate for the results panel" -- 2026-10-22,
// the second time. The map was pinned to a 2.9:1 letterbox whatever the window offered, which was
// right when the results shared the height with the canvas and wrong once the tab owned it.
test('the results map takes the height the tab gives it',async({page})=>{
  await page.setViewportSize({width:1600,height:1200});
  // The synthetic map fixture since 2026-11-11, when the heat example whose map opened first retired.
  await openMapFixture(page);
  await page.locator('[data-view="results"]').click();
  const map=page.locator('#map');
  await expect(map).toBeVisible();
  const box=await map.boundingBox();
  // Not a strip: the 2.9:1 letterbox this replaced would be 1024/2.9 = 353px at this width. 500 was the floor on the heat
  // map; the fixture's map carries a key line above it, measured 2026-11-11 at 495px, so the floor is 450, still well
  // clear of the strip. Lowered on purpose, and said so.
  expect(box.height).toBeGreaterThan(450);
  // And the panel below it is not mostly blank: the map reaches into the lower half.
  expect(box.y+box.height).toBeGreaterThan(700);
});
