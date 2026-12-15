import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** THE FOCUS INSET ON A STORY MAP'S LIVE MAP (the practitioner, 2026-12-14: "That sea level story map needs a zoom inset
 *  of Manila and its tide gauge and facilities. That inset is an art piece in the science. It's not just about showing a
 *  map but answering why"). The map's own inset settings drew the figure's inset and nothing on the story map: Manila's
 *  75 hospitals a blot beside the eight gauges. The live map draws the same inset: a ring round Manila, Manila enlarged
 *  in a round frame, the two joined by their outer tangents, the name above and a scale bar below. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2026-sea-level-rise-philippines/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'The sea-level worked example is not checked out beside this repository.';

test('a story map draws its map\'s focus inset: the ring, the frame, the two lines, the name and a scale',async({page},testInfo)=>{
  test.skip(!!skip,skip);test.setTimeout(420000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(BUNDLE.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  // The story map draws each chapter's map from the run kept for the write-up: the gauges' workflow is run first.
  await page.locator('[data-view="workflow"]').click();
  const gauges=page.locator('#workflow-select option',{hasText:'Which tide gauge’s projection applies to each facility'});
  await page.locator('#workflow-select').selectOption(await gauges.getAttribute('value'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  const view=page.locator('#publication-view');
  // The first chapter, Manila and its tide gauges: its map is the one the inset is set on.
  const first=view.locator('.story-section[data-story-section]').first();
  await expect(first.locator('h2')).toHaveText('Manila and its tide gauges',{timeout:60000});
  // THE SECTIONS ARE DRAWN ONCE MORE as the view settles (seen in the gate, 2026-12-14): the chapter is reached again
  // until it holds still.
  await expect(async()=>{await first.scrollIntoViewIfNeeded({timeout:2000});await first.click({timeout:2000});}).toPass({timeout:30000});
  const inset=view.locator('.story-inset');
  await expect(inset).toHaveCount(1,{timeout:30000});
  const frame=inset.locator('[data-inset-frame]');
  await expect(frame).toBeVisible();
  await expect(inset.locator('[data-inset-name]')).toHaveText(/Manila/);
  // The enlargement is a map of its own: Leaflet's panes drawn inside the round frame.
  await expect(frame.locator('.leaflet-pane').first()).toBeAttached();
  await expect(inset.locator('[data-inset-scale]')).toHaveText(/\d\s?(m|km)/);
  // The ring and the lines are drawn once the map has settled on its chapter.
  await expect(inset.locator('[data-inset-box]')).toHaveCount(1,{timeout:15000});
  await expect(inset.locator('[data-inset-line]')).toHaveCount(2);
  const f=await frame.boundingBox(),ring=await inset.locator('[data-inset-box]').boundingBox();
  expect(ring.width).toBeLessThan(f.width*0.9);
  // The frame round, as the figure's is, and large enough to read: a third of the map at least.
  const m=await view.locator('.story-map-inner .catchment-leaflet').first().boundingBox();
  expect(Math.abs(f.width-f.height)).toBeLessThan(2);
  expect(f.width).toBeGreaterThan(Math.min(m.width,m.height)*0.3);
  // Text read at 14 px or more (the practitioner reads small print with difficulty).
  for(const sel of ['[data-inset-name]','[data-inset-scale]']){
    const px=await inset.locator(sel).evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    expect(px,sel).toBeGreaterThanOrEqual(14);}
  await page.screenshot({path:testInfo.outputPath('story-inset.png')});
  expect(errors).toEqual([]);
});
