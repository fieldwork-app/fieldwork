import {test,expect} from './fixtures.mjs';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';

/** EVERY WORKFLOW OF THE SEA-LEVEL EXAMPLE RUNS ON A NEW DEVICE (the practitioner, 2026-12-12: *"A worked example where the
 *  user cannot move at all in most workflows results in immediate frustration (what kind of worked example is this,
 *  can't even make it work?)"*). Run in a fresh browser on 2026-12-12, five of its six workflows stopped: the projections
 *  waited for Fetch the table, and the rasters' windows or PSMSL's records were not on the device. Now the records are
 *  fetched from the example's own copy, the windows come from the example, and a table waiting to be fetched is one
 *  click, Fetch and run. Each workflow is opened and run as a learner would, and must finish. The example's files are
 *  answered from its checkout at the pinned commit, and EGM2008 from the cut of the real grid the from-scratch test uses,
 *  so nothing here is on the network. Chromium, as the other example tests. */
test.use({serviceWorkers:'block'});

const ID='urn:fieldwork:example:sea-level-rise-philippines';
const example=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id===ID);
const DIR=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);

test('each of the nine workflows runs to the end, opened in a fresh browser',async({page,browserName})=>{
  test.skip(browserName==='webkit','the example tests run on Chromium');
  test.skip(!existsSync(new URL('.git',DIR)),'the example is not checked out beside this repository');
  test.setTimeout(900000);
  const fetched=[];
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');fetched.push(path);
    try{route.fulfill({status:200,body:execFileSync('git',['-C',DIR.pathname,'show',`${example.commit}:${decodeURIComponent(path)}`],{maxBuffer:1<<30}),
      headers:{'access-control-allow-origin':'*'}});}
    catch{route.fulfill({status:404,body:''});}
  });
  const egm=readFileSync(new URL('fixtures/egm08-manila-surigao-cut.tif',import.meta.url));
  await page.route('https://cdn.proj.org/us_nga_egm08_25.tif',route=>{
    const cors={'access-control-allow-origin':'*','access-control-expose-headers':'content-range, content-length','accept-ranges':'bytes'};
    if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{...cors,'content-length':String(egm.length)}});
    const m=/bytes=(\d+)-(\d*)/.exec(route.request().headers().range??'');
    if(!m)return route.fulfill({status:200,body:egm,headers:cors});
    const a=Number(m[1]),b=Math.min(egm.length-1,m[2]?Number(m[2]):egm.length-1);
    return route.fulfill({status:206,body:egm.subarray(a,b+1),headers:{...cors,'content-range':`bytes ${a}-${b}/${egm.length}`}});
  });
  // THE NINTH WORKFLOW'S SATELLITE FILES (2026-12-25): Earth Search's one scene and band 11 cut to the window over Manila,
  // answered from the fixtures the from-scratch test uses, by byte range as S3 answers.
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
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn|arcgisonline/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:120000});
  await page.locator('[data-view="workflow"]').click();
  const names=await page.locator('#workflow-select option').allTextContents();
  expect(names.length).toBe(9);
  for(const name of names){
    await page.locator('#workflow-select').selectOption({label:name});
    await expect(page.locator('#run-button')).toBeEnabled({timeout:60000});
    await page.locator('#run-button').click();
    await expect(page.locator('#workflow-state')).toContainText(/Run complete|Not ready|failed|stopped/i,{timeout:600000});
    // A TABLE NOT YET FETCHED is one click: the message offers to fetch every such table and run.
    if(/Not ready/.test(await page.locator('#workflow-state').textContent()??'')){
      await page.locator('#toast').getByRole('button',{name:'Fetch and run'}).click();
      await expect(page.locator('#workflow-state')).toContainText(/Run complete|failed|stopped/i,{timeout:600000});
    }
    await expect(page.locator('#workflow-state'),`“${name}” runs to the end; the message said: ${await page.locator('#toast').textContent()}`)
      .toContainText('Run complete');
  }
  // RASTER INPUT READING SATELLITE FILES SAYS SO (the practitioner, 2026-12-26: *"I wonder why there is no preview"*). Its
  // Inspector said "Nothing kept yet: choose a GeoTIFF", and Configure… opened on WorldPop with "No file chosen.", though
  // the step had read band 11 into 584,260 cells. Its Configure… is now the satellite source and the last run's reading.
  await page.locator('#workflow-select').selectOption({label:'How much open water does the satellite see within 500 m of each hospital?'});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:600000});
  await page.locator('.react-flow__node',{hasText:'Band 11, Sentinel-2B'}).first().click();
  const result=page.locator('#inspector-content [data-raster-result]');
  await expect(result).toContainText('read from 1 of 1 file');
  await expect(result).not.toContainText('Nothing kept yet');
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('satellite files');
  await page.locator('#prepare-raster').click();
  const dialog=page.locator('#raster-satellite-config');
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText('WorldPop');
  await expect(dialog.locator('[data-satellite-reading]')).toContainText('nothing resampled');
  await expect(dialog.locator('[data-satellite-reading]')).toContainText('20 m');
  await dialog.locator('#config-cancel').click();
  expect(fetched.filter(p=>p.startsWith('windows/')).length,'the rasters’ windows came from the example').toBe(6);
  expect(fetched.some(p=>p.endsWith('psmsl-annual-philippine-gauges.zip')),'PSMSL’s records were fetched from the example’s copy').toBe(true);
});
