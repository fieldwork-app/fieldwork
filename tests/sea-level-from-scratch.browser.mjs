import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {performManual} from './manual-runner.mjs';

/** SEA-LEVEL RISE AT MANILA'S HEALTH FACILITIES, FROM AN EMPTY CANVAS, by performing
 *  example-2026-sea-level-rise-philippines' own manual. The projections are fetched from raw.githubusercontent.com at a
 *  fixed commit, and this test answers that URL from the checkout beside this repository. SEA_LEVEL_EXPORT saves the
 *  project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const skip=existsSync(MANUAL)?false:'example-2026-sea-level-rise-philippines is not checked out beside this repository.';

test('sea-level rise at Manila’s health facilities, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(1_800_000); // EIGHT WORKFLOWS BUILT BY HAND, rasters among them: 8.2 minutes in Linux WebKit here, past 10 on a CI runner (2026-12-14), as Brazil's gets.
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*','content-type':'text/plain'}});
  });
  // EGM2008 AT cdn.proj.org, answered from a cut of the real grid around Manila and Surigao (134 x 136 nodes, from PROJ's
  // us_nga_egm08_25.tif; Manila's 24 x 24 nodes are those of tests/fixtures/egm08-manila-cut.tif), by byte range as the
  // CDN answers, so the test runs offline. The bundle the example publishes is exported with SEA_LEVEL_EXPORT against the real file.
  if(!process.env.SEA_LEVEL_EXPORT){
    const egm=readFileSync(new URL('fixtures/egm08-manila-surigao-cut.tif',import.meta.url));
    await page.route('https://cdn.proj.org/us_nga_egm08_25.tif',route=>{
      const cors={'access-control-allow-origin':'*','access-control-expose-headers':'content-range, content-length','accept-ranges':'bytes'};
      if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{...cors,'content-length':String(egm.length)}});
      const m=/bytes=(\d+)-(\d*)/.exec(route.request().headers().range??'');
      if(!m)return route.fulfill({status:200,body:egm,headers:cors});
      const a=Number(m[1]),b=Math.min(egm.length-1,m[2]?Number(m[2]):egm.length-1);
      return route.fulfill({status:206,body:egm.subarray(a,b+1),headers:{...cors,'content-range':`bytes ${a}-${b}/${egm.length}`}});
    });
  }
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  for(const [index,workflow] of manual.workflows.entries()){
    await performManual(page,workflow,{repo:REPO});
    await page.screenshot({path:`test-results/sea-level-${index+1}.png`});
    // THE COUNT THE PYTHON CHECK MADE (2026-12-12, on the registry's 75 hospitals in Manila's box, the ground the cell
    // containing each in data/deltadtm-manila.tif, the level 2.0809 m): 6 hospitals on ground below the projected sea
    // level, 69 above it. Read since 2026-12-14 from the bars of its chart, in the third workflow and again at Manila in
    // the fifth, by the bars' own labels.
    // EVERY DECADE, EVERY SCENARIO (2026-12-15): the eighth workflow's Middle line and its range, from the lab's extract
    // by decade, one shaded range and one line for each of AR6's five scenarios at medium confidence.
    if(index===7){
      const chart=page.locator('#vega-chart');
      await expect(chart.locator('path[aria-roledescription="area mark"]')).toHaveCount(5,{timeout:30000});
      await expect(chart.locator('path[aria-roledescription="line mark"]')).toHaveCount(5);
      await expect(chart.locator('svg').first()).toContainText('Projected rise at Manila, South Harbor, every decade to 2150');
      continue;
    }
    if(index!==2&&index!==4)continue;
    await page.locator('[data-view="results"]').click();
    await page.locator('#result-tabs button').filter({hasText:/How many of Manila’s hospitals|How many facilities/}).first().click();
    const bars=async()=>(await page.locator('[aria-roledescription="bar"]:visible').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')))).join(' | ');
    await expect.poll(bars,{timeout:30000}).toMatch(/Reaches\b[^|]*(?<![\d.])6(?![\d.])/);
    await expect.poll(bars,{timeout:30000}).toMatch(/StaysBelow\b[^|]*(?<![\d.])69(?![\d.])/);
    console.log(`workflow ${index+1} bars:`,await bars());
  }
  // THE STORY MAP WRITTEN WHOLE (2026-12-14, the practitioner: "Not a half filled template"): a chapter for each workflow,
  // marked in the steps' Inspectors in the order they were marked; its parts written in it; seven Explore stops, each a
  // note with its diagram.
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  const chapters=page.locator('#publication-view .story-section:not(.story-explore-stop) h2');
  await expect(chapters).toHaveText(['Manila and its tide gauges','How much the sea will rise','Which hospitals the rise reaches',
    'Where Manila’s ground is below the 2100 level','How fast the sea is rising',
    // SIX SINCE 2026-12-15: workflow 8's chart, every decade and scenario (the practitioner: "Yes to Kopp style figure").
    'How the rise grows to 2150'],{timeout:60000});
  const stops=page.locator('#publication-view .story-explore-stop');
  // SIX SINCE 2026-12-15: the write-up's diagram of heights, at the story's width, second (the practitioner: "We also should
  // include our diagram about tide gauges which are in the notes").
  // SEVEN SINCE 2026-12-15: a photo of a tide gauge, second (the practitioner: "Can we look for a picture or tide gauge?").
  await expect(stops).toHaveCount(7);
  await expect(stops.locator('figure img, figure svg')).toHaveCount(7);
  await expect(stops.first()).toContainText('One question, eight workflows');
  await expect(stops.nth(1)).toContainText('What a tide gauge is');
  await expect(stops.nth(1).locator('figure img')).toHaveAttribute('alt',/cone-shaped sensor/);
  await expect(stops.nth(1).locator('figure')).toContainText('Kerry Raymond, CC BY 4.0');
  await expect(stops.nth(2)).toContainText('Heights on a low coast');
  await expect(stops.last()).toContainText('What this does not say');
  for(const part of ['role:storySubtitle','role:storyIntroduction','role:conclusion','role:storyAbout','role:storyCredits'])
    await expect(page.locator(`#publication-view [data-pub-part="${part}"]:not(.story-unwritten)`),`the story map’s ${part} is written`).toBeVisible();
  await expect(page.locator('#publication-view .story-unwritten')).toHaveCount(0);
  // ITS OWN TITLE, NOT THE PROJECT'S NAME (the practitioner, 2026-12-15: "For sea level example just add a draft title"):
  // drawn either way, so the button says whether one was written.
  await expect(page.locator('#publication-view [data-pub-write="role:title"]')).toHaveText('Edit title');
  await expect(page.locator('#publication-view h1[data-pub-part="role:title"]')).toHaveText('Which of Manila’s hospitals stand below the sea projected for 2100?');
  // THE INTRODUCTION COUNTS THE CHAPTERS THERE ARE (2026-12-15): it told readers "Read through the seven chapters" of a
  // story with five, a count no check read.
  const said=(await page.locator('#publication-view [data-pub-part="role:storyIntroduction"]').innerText()).match(/(\w+) chapters/)?.[1];
  expect(said,'the introduction says how many chapters').toBe(['none','one','two','three','four','five','six','seven','eight','nine'][await chapters.count()]);
  await page.screenshot({path:'test-results/sea-level-story.png'});
  await page.locator('#publication-view [data-publication-back]').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Sea-level rise at Manila'}).first();
  await expect(block).toContainText(`${manual.workflows.length} workflow`);
  if(process.env.SEA_LEVEL_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.SEA_LEVEL_EXPORT);
  }
});
