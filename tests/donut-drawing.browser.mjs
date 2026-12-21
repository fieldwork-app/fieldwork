import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';

/** THE DONUT DRAWN AS THE GEOPRIVACY NOTEBOOK DRAWS IT (2026-12-20, the practitioner: "The key gap ... is showing the donut
 *  inner and outer band of donut and the directed line from original point to displaced point. The displacement also
 *  carries the bearing in degrees."). On Snow's 250 deaths: every move an arrow, three in full with their rings and
 *  bearing; Show me how's band and bearing for one home; the run's own moves from the Result. */
const label=/^\d{1,3}°, \d+ m$/;
test('Move points in a donut draws each move as an arrow with its band and its bearing',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=snow-geoprivacy');await page.waitForSelector('html[data-ready]');
  await runOpened(page,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="move"]').click();
  // THE RUN'S MOVES, opened from the Result.
  await page.locator('#donut-draw-moves').click();
  const moves=page.locator('#donut-moves-dialog');
  await expect(moves.locator('.walk-arrow-look')).toHaveCount(3);
  await expect(moves.locator('.walk-arrow-gone')).toHaveCount(247);
  const said=await moves.locator('svg.walk-drawing text').allTextContents();
  expect(said.filter(t=>label.test(t))).toHaveLength(3);
  await moves.locator('#config-cancel').click();
  // THE PREVIEW, by the same drawing.
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator('#donut-dialog');
  await expect(d.locator('.preview-drawing .walk-arrow-look')).toHaveCount(3);
  await expect(d.locator('.preview-drawing')).toContainText('bearing in degrees clockwise from north');
  // SHOW ME HOW: Home 1's band, filled, and the arrow labelled with the bearing the seed drew.
  await d.locator('[data-show-me]').click();
  const walk=page.locator('#table-walkthrough');
  for(let i=0;i<3;i++)await walk.locator('[data-walk-step]').click();
  await expect(walk.locator('.walk-say')).toContainText('Seed 42 picks a bearing, 91° clockwise from north, and a distance in the band, 57 m');
  await expect(walk.locator('svg.walk-drawing .walk-band')).toHaveCount(1);
  await expect(walk.locator('svg.walk-drawing .walk-arrow-look')).toHaveCount(1);
  await expect(walk.locator('svg.walk-drawing text',{hasText:'91°, 57 m'})).toHaveCount(1);
  await walk.locator('[data-walk-step]').click();
  await expect(walk.locator('svg.walk-drawing .walk-arrow-look')).toHaveCount(6);
  await expect(walk.locator('table').first()).toContainText('Bearing');
  expect(errors).toEqual([]);
});
