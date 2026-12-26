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
  test.setTimeout(1_800_000); // NINE WORKFLOWS BUILT BY HAND (eight until 2026-12-25), rasters among them: 8.2 minutes in Linux WebKit here, past 10 on a CI runner (2026-12-14), as Brazil's gets.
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
    // SENTINEL-2 ON EARTH SEARCH (the ninth workflow, 2026-12-25), answered from what Earth Search gave that day: the
    // search's one scene, its record cut to three of its files, and band 11 cut to the window over Manila's study area
    // (655 x 892 cells of 20 m in UTM zone 51N, the stored values unchanged; read again with rasterio, they agree cell for
    // cell). A window cut from the file keeps its place in the zone, so the read takes the same cells as from the whole.
    const stac=readFileSync(new URL('fixtures/earth-search-s2b-51pts-20250106.json',import.meta.url));
    await page.route(/^https:\/\/earth-search\.aws\.element84\.com\/v1\/search\?/,route=>route.fulfill({status:200,body:stac,
      headers:{'access-control-allow-origin':'*','content-type':'application/geo+json'}}));
    const b11=readFileSync(new URL('fixtures/s2b-51pts-20250106-b11-manila-cut.tif',import.meta.url));
    await page.route('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/P/TS/2025/1/S2B_51PTS_20250106_0_L2A/B11.tif',route=>{
      const cors={'access-control-allow-origin':'*','access-control-expose-headers':'content-range, content-length','accept-ranges':'bytes'};
      if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{...cors,'content-length':String(b11.length)}});
      const m=/bytes=(\d+)-(\d*)/.exec(route.request().headers().range??'');
      if(!m)return route.fulfill({status:200,body:b11,headers:cors});
      const a=Number(m[1]),b=Math.min(b11.length-1,m[2]?Number(m[2]):b11.length-1);
      return route.fulfill({status:206,body:b11.subarray(a,b+1),headers:{...cors,'content-range':`bytes ${a}-${b}/${b11.length}`}});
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
    // THE WATER THE SATELLITE SEES (the ninth workflow, 2026-12-25), against the count made in Python on the window read
    // again with rasterio: circles of 128 sides on the ellipsoid from pyproj, the study area clipped by every cell it
    // touches, and the cells whose centre is inside each circle counted with shapely, those below -0.05 as water. All 75
    // hospitals agreed, cell for cell: 2,347 water cells of 145,351; water near 44, more than a tenth at 3, the most at
    // Tondo Medical Center, 587 of 1,961.
    if(index===8){
      await page.locator('[data-view="workflow"]').click();
      // The Raster input card, not Clip raster's, which names it on a port.
      await expect(page.locator('.react-flow__node').filter({hasText:'Reads the satellite files connected'})).toHaveCount(1);
      await page.locator('[data-view="results"]').click();
      await page.locator('#result-tabs button').filter({hasText:'Point table'}).last().click();
      const rows=[];
      for(let pages=0;pages<5;pages++){
        rows.push(...await page.evaluate(()=>{const t=[...document.querySelectorAll('table')].find(t=>t.offsetParent&&[...t.querySelectorAll('thead th')].some(h=>h.textContent.trim()==='water_share'));
          const heads=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());
          return [...t.querySelectorAll('tbody tr')].map(tr=>Object.fromEntries([...tr.children].map((c,i)=>[heads[i],c.textContent.trim()])));}));
        const next=page.locator('button:visible').filter({hasText:/^Next/}).first();
        if(!await next.count()||await next.isDisabled())break;
        await next.click();
      }
      expect(new Set(rows.map(r=>r.name)).size,'every hospital, once').toBe(75);
      const n=column=>rows.map(r=>Number(r[column]));
      expect(n('cells').reduce((a,b)=>a+b,0),'water cells in the circles').toBe(2347);
      expect(n('cells_in_circle').reduce((a,b)=>a+b,0),'cells in the circles').toBe(145351);
      expect(n('cells').filter(v=>v>0).length,'hospitals with water near').toBe(44);
      expect(n('water_share').filter(v=>v>0.1).length,'hospitals with more than a tenth').toBe(3);
      const tondo=rows.find(r=>r.name==='Tondo Medical Center');
      expect([tondo.cells,tondo.cells_in_circle]).toEqual(['587','1961']);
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
  // marked in the steps' Inspectors in the order they were marked; its parts written in it; nine Explore stops, each a
  // note with its diagram.
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="story-map"]').click();
  const chapters=page.locator('#publication-view .story-section:not(.story-explore-stop) h2');
  await expect(chapters).toHaveText(['Manila and its tide gauges','How much the sea will rise','Which hospitals the rise reaches',
    'Where Manila’s ground is below the 2100 level','How fast the sea is rising',
    // SIX SINCE 2026-12-15: workflow 8's chart, every decade and scenario (the practitioner: "Yes to Kopp style figure").
    'How the rise grows to 2150',
    // SEVEN SINCE 2026-12-25: workflow 9's map, the open water the satellite sees (the practitioner: "Yes, add it as
    // workflow 9 and chapter 7").
    'What the satellite sees near the hospitals'],{timeout:60000});
  const stops=page.locator('#publication-view .story-explore-stop');
  // SIX SINCE 2026-12-15: the write-up's diagram of heights, at the story's width, second (the practitioner: "We also should
  // include our diagram about tide gauges which are in the notes").
  // SEVEN SINCE 2026-12-15: a photo of a tide gauge, second (the practitioner: "Can we look for a picture or tide gauge?").
  // NINE SINCE 2026-12-25: what Sentinel-2 is, and how its files are found and read, before the limits (the practitioner:
  // "We have to explain what Sentinel 2a satellite and its data are. And in Explore, we also need to describe the process
  // for downloading satellite data or what makes sense as an exploration flow.").
  await expect(stops).toHaveCount(9);
  await expect(stops.locator('figure img, figure svg')).toHaveCount(9);
  await expect(stops.first()).toContainText('One question, nine workflows');
  await expect(stops.nth(6)).toContainText('What Sentinel-2 sees');
  await expect(stops.nth(7)).toContainText('How the satellite files are found and read');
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
