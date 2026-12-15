import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A TABLE NOT YET FETCHED IS NOT A FAILED RUN (0.228, found timing the worked examples, 2026-12-12). On a device that has
 *  not fetched it, five examples' tables are not yet here: Sierra Leone, Brazil, the rulesets, NYC and London's ozone.
 *  Run workflow said "Run failed" and a failure message, where nothing failed: the step waits for the learner to choose
 *  Fetch the table. A map image not yet placed already said so (2026-11-28); every wait `waitsFor` knows is said the
 *  same way, the one Run workflows in Notes reports, and the step is offered. Run makes no request for the table. */
test.use({serviceWorkers:'block'});

test('Run on a fetched table not yet here says what it waits for, and is not a failure',async({page})=>{
  const errors=collectPageErrors(page);
  // The example's project comes from its repository; the table, under data/, is not to be fetched by Run.
  let tableFetched=0;
  await page.route(/raw\.githubusercontent\.com\/.*\/data\/|zenodo\.org/,route=>{tableFetched++;route.abort('failed');});
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn\.com/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=sierra-leone-measles');
  await page.waitForSelector('html[data-ready]',{state:'attached'});
  await expect(page.locator('#toast')).toContainText('opened',{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('Not ready to run',{timeout:20000});
  const toast=page.locator('#toast');
  await expect(toast).toContainText('Fetch the table');
  await expect(toast).not.toHaveClass(/failure/);
  expect(tableFetched,'Run itself fetches nothing').toBe(0);
  // A CHANGE TO THE WORKFLOW KEEPS THE MESSAGE (0.231, found by WebKit's verify run on PR #51's merge): the check made on
  // each change did not count a table waiting to be fetched, so it found nothing missing and took the message, and its
  // Fetch and run, away.
  const moved=page.locator('.react-flow__node').first();
  const saved=()=>page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.map(n=>[n.x,n.y])));
  const before=await saved();
  // THE DRAG TRIED AGAIN UNTIL THE STEP MOVES (2026-12-15: two gates in a row, under load, read the step's place while the
  // canvas was still fitting itself after opening, and the drag missed it). The move is the setup; the message is the test.
  await expect(async()=>{const box=await moved.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+12);await page.mouse.down();
    await page.mouse.move(box.x+box.width/2+60,box.y+52,{steps:6});await page.mouse.up();
    await expect.poll(saved,{message:'the step was moved, a change to the workflow',timeout:3000}).not.toBe(before);}).toPass({timeout:30000});
  await expect(toast).toContainText('Fetch the table');
  await expect(toast.getByRole('button',{name:'Fetch and run'})).toBeVisible();
  await expect(page.locator('#workflow-state')).toHaveText('Not ready to run');
  // ONE CLICK TO FETCH AND RUN (2026-12-12, the practitioner: "A worked example where the user cannot move at all in most
  // workflows results in immediate frustration"): the message offers it; here the source cannot be reached, and says so.
  await toast.getByRole('button',{name:'Fetch and run'}).click();
  await expect(toast).toContainText('could not be fetched',{timeout:30000});
  await expect(toast).toHaveClass(/failure/);
  expect(tableFetched,'Fetch and run asked for the table').toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

