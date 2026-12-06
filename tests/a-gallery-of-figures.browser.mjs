import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** A GALLERY (experiment 244, 2026-12-06). The practitioner: "Perhaps we can have another type of output so we can show
 *  visual products - a gallery!" Draft as Gallery lays out the project's charts and maps only, two to a row, each
 *  numbered, captioned by its note and naming its workflow. On South London, opened from its repository. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-1855-cholera-south-london/',import.meta.url);
const skip=existsSync(REPO)?false:'example-1855-cholera-south-london is not checked out beside this repository.';

test('Draft as Gallery: the figures alone, two to a row, each captioned and naming its workflow',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(400000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1300,height:1600});
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-1855-cholera-south-london\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  // TILES HELD BACK UNTIL THE DRAFT IS OPEN, as a real tile server is slow: the draft opens before its maps are drawn, as
  // it does for a person. Then handed on to the fixture's blank tile.
  let release;const opened=new Promise(r=>{release=r;});
  await page.route(/^https:\/\/([abc]\.)?tile\.(openstreetmap|opentopomap)\.org\//,async route=>{await opened;await route.fallback();});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:300000});}
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication]').click();
  const view=page.locator('#publication-view'),paper=view.locator('.publication-page');
  await view.locator('[data-publication-kind]').selectOption('gallery');
  await expect(paper.locator('.pub-kicker')).toHaveText('Gallery');
  await expect(paper.getByText('Drawing the map\u2026').first()).toBeVisible();
  release();
  // A map drawn after the draft opened arrives in it, without changing the kind (it stayed "Drawing the map…").
  await expect(paper.getByText('Drawing the map\u2026')).toHaveCount(0,{timeout:60000});
  await expect(paper.locator('h2')).toHaveCount(0);
  await expect(paper.locator('.pub-table,.pub-prompt')).toHaveCount(0);
  // The plate the project placed is shown as an input brings it in, first, from an object URL and not as text in the page.
  const plate=paper.locator('.pub-gallery > .pub-figure').first();
  await expect(plate.locator('[data-figure="image"] img')).toHaveAttribute('src',/^blob:/);
  await expect(plate.locator('.pub-caption')).toContainText(/Map 2[\s\S]*pixels, placed/);
  // Two workflows hold the same plate: one figure, naming both.
  await expect(paper.locator('[data-figure="image"]')).toHaveCount(1);
  await expect(plate.locator('.pub-from')).toContainText(/^Workflows: .+; .+/);
  const figures=paper.locator('.pub-gallery > .pub-figure');
  const n=await figures.count();
  expect(n,'South London has more than one chart or map').toBeGreaterThan(1);
  await expect(figures.locator('.pub-from')).toHaveCount(n);
  const numbers=await figures.locator('.pub-caption > strong:first-child').allTextContents();
  expect(numbers).toEqual(numbers.map((_,i)=>`Figure ${i+1}.`));
  // Two to a row.
  const [a,b]=[await figures.nth(0).boundingBox(),await figures.nth(1).boundingBox()];
  expect(Math.abs(a.y-b.y)<2&&b.x>a.x+a.width-4,'the first two side by side').toBe(true);
  // A width set in the gallery is the gallery's alone.
  // A figure from a note, which the publication shows too; an input's picture is the gallery's alone.
  const fromNote=paper.locator('.pub-gallery > .pub-figure:not([data-pub-note^="input:"])').first();
  const id=await fromNote.getAttribute('data-pub-note');
  await fromNote.locator('[data-pub-width]').selectOption('third');
  await expect(paper.locator(`.pub-figure[data-pub-note="${id}"]`)).toHaveClass(/pub-w-third/);
  await view.locator('[data-publication-kind]').selectOption('publication');
  await expect(paper.locator(`.pub-figure[data-pub-note="${id}"]`)).toHaveClass(/pub-w-full/);
  await view.locator('[data-publication-kind]').selectOption('gallery');
  await expect(paper.locator(`.pub-figure[data-pub-note="${id}"]`)).toHaveClass(/pub-w-third/);
  await expect(paper.locator(`.pub-figure[data-pub-note="${id}"] [data-pub-place] option`)).toHaveText(['On its own line','Left out of this product']);
  expect(errors).toEqual([]);
});

/** A PICTURE SOMEBODY PUT IN THEIR NOTE IS IN THE GALLERY (experiment 244; the practitioner, 2026-12-06: "Yes to picture
 *  from notes and this should be testable"). On the Manila sea-level example, whose Introduction holds a drawn
 *  cross-section of the coast. Nothing is run: a note's picture is there before any workflow is. */
const SEA=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const noSea=existsSync(SEA)?false:'example-2026-sea-level-rise-philippines is not checked out beside this repository.';
test('Draft as Gallery: a picture put in a note is a figure, captioned by its note',async({page})=>{
  test.skip(!!noSea,noSea);test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,SEA)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:sea-level-rise-philippines"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:sea-level-rise-philippines"]')).toContainText('digest matched',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication]').first().click();
  const view=page.locator('#publication-view'),paper=view.locator('.publication-page');
  await view.locator('[data-publication-kind]').selectOption('gallery');
  const picture=paper.locator('.pub-gallery > .pub-figure:has([data-note-image])');
  await expect(picture).toHaveCount(1);
  await expect(picture.locator('img')).toHaveAttribute('alt',/cross-section of a low coast/);
  await expect(picture.locator('.pub-caption > strong:first-child')).toHaveText(/^Figure \d+\.$/);
  await expect(picture.locator('.pub-caption')).toContainText('A projected rise is a change in the sea');
  expect(errors).toEqual([]);
});
