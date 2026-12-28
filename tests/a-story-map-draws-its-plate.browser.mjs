import {test,expect} from './fixtures.mjs';
import {existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** A STORY MAP DRAWS ITS MAP'S PLATE (the practitioner, 2026-12-28: "Map2 does not seem to show up on the Story Map map
 *  even if there is a checkbox"). The Results map adds a georeferenced image to its layers from the Map step's canvas,
 *  because a run's output does not carry it; the story map drew each chapter from the run's output alone, so Snow's Map 2
 *  was never on it. Its chapter on Map 2 as published draws the plate, with its layer in the list. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-1855-cholera-south-london/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'The South London worked example is not checked out beside this repository.';

test('the story map\'s chapter on Map 2 draws the plate under its other layers',async({page},testInfo)=>{
  test.skip(!!skip,skip);test.setTimeout(420000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles(BUNDLE.pathname);
  await expect(page.locator('.toast').last()).toContainText(/imported with \d+ workflows/,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  const plate=page.locator('#workflow-select option',{hasText:'What did Snow’s Map 2 show in 1855?'});
  await page.locator('#workflow-select').selectOption(await plate.getAttribute('value'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  const view=page.locator('#publication-view');
  const chapter=view.locator('.story-section[data-story-section]',{has:page.locator('h2',{hasText:'Snow’s Map 2 as published in 1855'})});
  await expect(chapter).toHaveCount(1,{timeout:60000});
  await expect(async()=>{await chapter.scrollIntoViewIfNeeded({timeout:2000});await chapter.click({timeout:2000});}).toPass({timeout:30000});
  const map=view.locator('.story-map-inner');
  await expect(map.locator('img.map-plate-image')).toHaveCount(1,{timeout:30000});
  const src=await map.locator('img.map-plate-image').getAttribute('src');
  expect(src?.length??0).toBeGreaterThan(1000);
  const box=await map.locator('img.map-plate-image').boundingBox();
  expect(box.width).toBeGreaterThan(50);
  await page.screenshot({path:testInfo.outputPath('story-plate.png')});
  expect(errors).toEqual([]);
});
