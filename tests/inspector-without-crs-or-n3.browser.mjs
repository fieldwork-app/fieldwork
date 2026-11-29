import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {blankWorkflow,newStudyArea,bboxPolygon} from '../build/study-area.js';

/** WHAT AN INSPECTOR DOES NOT SHOW (the practitioner, 2026-11-28):
 *  - "There should be no links to N3 in Inspector panels."
 *  - "The Coordinate Reference System should not be displayed in Inspector panels: (1) They are the default
 *    representation (2) We surface other CRSs if needed (3) They should instead be shown in the configure dialog."
 *  - The study area's "Measuring in metres will use UTM zone …" "does not need to be there at all. That can be in the
 *    Manual." (docs/widgets/study_area.md)
 *  On Snow's walking-time example, whose study area is a drawn box, and on the four other widgets that showed the
 *  reference system, each added to a blank canvas. */
test.use({serviceWorkers:'block'});

const crsInConfigure=async(page)=>{
  await page.locator('#configure-step').click();
  const section=page.locator('dialog[open] [data-config-section="coordinate reference system"]');
  await expect(section).toContainText('WGS84 · EPSG:4326');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
};

test('the study area Inspector has no N3 link, no reference system and no zone advice; the editor shows the system',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=snow-isochrone');
  await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="study"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('bounding box');
  await expect(inspector).not.toContainText(/Inspect N3|N3 facts/);
  await expect(inspector.locator('[data-spatial-reference]')).toHaveCount(0);
  await expect(inspector).not.toContainText('Coordinate reference system');
  await expect(inspector.locator('[data-zone-advice]')).toHaveCount(0);
  await expect(inspector).not.toContainText('Measuring in metres');
  await inspector.getByRole('button',{name:'Edit area on map'}).click();
  await expect(page.locator('#area-crs')).toContainText('WGS84 · EPSG:4326');
  expect(errors).toEqual([]);
});

// IN SNOW'S WALKING-TIME EXAMPLE: its pumps are Point data, and it draws a Map and a Table.
for(const [id,label] of [['pumps','Point data'],['map','Map'],['table','Table']]){
  test(`${label}: the reference system is in Configure, not the Inspector`,async({page})=>{
    const errors=collectPageErrors(page);
    await page.goto('/?example=snow-isochrone');
    await page.waitForSelector('html[data-ready]');
    await page.locator('[data-view="workflow"]').click();
    await page.locator(`.react-flow__node[data-id="${id}"]`).click();
    const inspector=page.locator('#inspector-content');
    await expect(inspector.locator('#configure-step')).toBeVisible();
    await expect(inspector.locator('[data-spatial-reference]')).toHaveCount(0);
    await expect(inspector).not.toContainText('Coordinate reference system');
    await crsInConfigure(page);
    expect(errors).toEqual([]);
  });
}

// CALCULATE AREA, added beside a study area as area-measurement.browser.mjs adds it.
test('Calculate area: the reference system is in Configure, not the Inspector',async({page})=>{
  const errors=collectPageErrors(page);
  const w=blankWorkflow();
  w.nodes=[{...newStudyArea(),id:'area',x:50,y:70}];
  w.nodes[0].params={...w.nodes[0].params,label:'Box',selectionMode:'bbox',geometry:bboxPolygon(25.89,-24.7,25.91,-24.68)};
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'area.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="measure_area"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector.locator('#configure-step')).toBeVisible();
  await expect(inspector.locator('[data-spatial-reference]')).toHaveCount(0);
  await expect(inspector).not.toContainText('Coordinate reference system');
  await crsInConfigure(page);
  expect(errors).toEqual([]);
});
