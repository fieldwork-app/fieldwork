import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {performManual} from './manual-runner.mjs';
import {writeArrayBuffer} from 'geotiff';
import {serveRange} from './fixtures/s5p-fixture.mjs';

/** DENGUE IN RIO DE JANEIRO STATE, 2024, FROM AN EMPTY CANVAS, by performing the example's own manual (experiment 180).
 *
 *  The table is an extract of DATASET_MULTIMODAL_V8 (CC BY 4.0) committed to the example's repository, and the manual
 *  fetches it from raw.githubusercontent.com at a fixed commit. This test answers that URL from the checkout beside
 *  this repository, by path, so it reads the bytes the commit holds without the network. The boundaries come from
 *  geoBoundaries' recorded copy where one is saved (recorded-copies.mjs), and live otherwise. BRAZIL_EXPORT saves the project for the example repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-2024-brazil-dengue/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const skip=existsSync(MANUAL)?false:'example-2024-brazil-dengue is not checked out beside this repository.';

test('dengue in Rio de Janeiro state, 2024, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  // AN EXPORT IS ONLY EVER OF A LIVE RUN (2026-11-19). The Brazil example was published for twelve days holding this test's
  // made-up satellite files, because an export was saved from a run whose services were stubbed.
  if(process.env.BRAZIL_EXPORT&&!process.env.BRAZIL_SATELLITE_LIVE)throw new Error('BRAZIL_EXPORT saves the project for the example repository, so set BRAZIL_SATELLITE_LIVE too: an export of a stubbed run publishes the stub.');
  // Sixteen years in the fifth workflow (experiment 182): about 2,900 satellite files and seven models of 77,000 rows.
  test.setTimeout(process.env.BRAZIL_SATELLITE_LIVE?7200_000:1800_000);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2024-brazil-dengue\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*','content-type':'text/plain'}});
  });
  // THE SATELLITE FILES ARE MADE HERE unless BRAZIL_SATELLITE_LIVE is set: every 8-day period of 2024 from each MODIS
  // satellite, each the same 60 x 40 km grid of 1 km cells over Rio de Janeiro city in the sinusoidal projection, good
  // quality and clear every day. The temperature differs from period to period (14,500 + 40 per period, stored), so the
  // lag models have something to estimate; some municipalities have cells and the rest say they have none. The
  // playback checks the steps, not MODIS.
  if(!process.env.BRAZIL_SATELLITE_LIVE){
    const R=6371007.181,X0=Math.round(R*(-43.75*Math.PI/180)*Math.cos(-22.75*Math.PI/180)),Y0=Math.round(R*(-22.75*Math.PI/180)),W=60,H=40;
    const tif=(fill,bits)=>Buffer.from(writeArrayBuffer(bits===16?new Uint16Array(W*H).fill(fill):new Uint8Array(W*H).fill(fill),
      {width:W,height:H,BitsPerSample:[bits],SampleFormat:[1],SamplesPerPixel:[1],PhotometricInterpretation:1,
        ModelPixelScale:[1000,1000,0],ModelTiepoint:[0,0,0,X0,Y0,0],GTModelTypeGeoKey:1,GTRasterTypeGeoKey:1,ProjectedCSTypeGeoKey:32767}));
    const fixed={QC_Day:tif(0,8),Clear_sky_days:tif(255,8),QC_Night:tif(0,8),Clear_sky_nights:tif(255,8)};
    // Every 8-day period MODIS makes, 2010 to 2025: it starts again on 1 January each year (experiment 182).
    const DAY=86400000,starts=Array.from({length:16},(_,y)=>Array.from({length:46},(_,i)=>
      new Date(Date.UTC(2010+y,0,1)+i*8*DAY).toISOString().slice(0,10))).flat();
    const lst=new Map();
    await page.route(/modiseuwest\.blob\.core\.windows\.net/,route=>{
      const url=route.request().url(),key=Object.keys({...fixed,LST_Day_1km:0,LST_Night_1km:0}).find(k=>url.includes(`_${k}.tif`));
      if(fixed[key])return serveRange(route,fixed[key]);
      const index=Number(/\.p(\d+)\./.exec(url)[1]);
      // The temperature differs from period to period, and within a month, so the models have something to estimate.
      // AND FROM PLACE TO PLACE (2026-12-08): warmer to the east and south by a few tenths of a degree a cell, so each
      // municipality's median differs and the seventh workflow's Moran's I has a layer that is not one value throughout.
      if(!lst.has(index))lst.set(index,Buffer.from(writeArrayBuffer(Uint16Array.from({length:W*H},(_,i)=>14500+(index*37)%400+(i%W)*3+Math.floor(i/W)*2),
        {width:W,height:H,BitsPerSample:[16],SampleFormat:[1],SamplesPerPixel:[1],PhotometricInterpretation:1,
          ModelPixelScale:[1000,1000,0],ModelTiepoint:[0,0,0,X0,Y0,0],GTModelTypeGeoKey:1,GTRasterTypeGeoKey:1,ProjectedCSTypeGeoKey:32767})));
      return serveRange(route,lst.get(index));});
    await page.route(/planetarycomputer\.microsoft\.com\/api\/sas\/v1\/token\/modiseuwest/,route=>route.fulfill({status:200,
      contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({token:'st=fixture&sig=none','msft:expiry':'2099-01-01T00:00:00Z'})}));
    // A year's last period ends on 31 December, as MODIS's does, not seven days on (experiment 182).
    const item=(platform,index)=>{const start=starts[index],seven=new Date(Date.parse(start)+7*DAY).toISOString().slice(0,10),
      end=seven.slice(0,4)===start.slice(0,4)?seven:`${start.slice(0,4)}-12-31`;
      const id=`${platform==='terra'?'MOD':'MYD'}11A2.p${index}.fixture`;
      return {type:'Feature',id,bbox:[-45,-24,-40,-20],geometry:null,properties:{datetime:null,start_datetime:`${start}T00:00:00Z`,end_datetime:`${end}T23:59:59Z`,platform},
        assets:Object.fromEntries(['LST_Day_1km','QC_Day','Clear_sky_days','LST_Night_1km','QC_Night','Clear_sky_nights'].map(k=>[k,{href:`https://modiseuwest.blob.core.windows.net/modis-061-cogs/fixture/${id}_${k}.tif`,
          type:'image/tiff; application=geotiff; profile=cloud-optimized',roles:['data']}]))};};
    // The search's own dates decide which periods it is given, as the catalog's would.
    await page.route(/planetarycomputer\.microsoft\.com\/api\/stac\/v1\/collections\/modis-11A2-061\/items/,route=>{
      const [from,until]=(new URL(route.request().url()).searchParams.get('datetime')??'').split('/').map(x=>x.slice(0,10));
      route.fulfill({status:200,contentType:'application/geo+json',headers:{'access-control-allow-origin':'*'},
        body:JSON.stringify({type:'FeatureCollection',links:[],
          features:starts.flatMap((start,i)=>start>=from&&start<=until?[item('terra',i),item('aqua',i)]:[])})});});
    // COPERNICUS DEM, made here too (experiment 235): one file per 1° square over the state, each 100 x 100 cells of
    // 0.01°, point-registered as the real files are, the land rising to the north-west. No dates: one surface.
    const squares=[21,22,23,24].flatMap(s=>[41,42,43,44,45].map(w=>({s,w})));
    const demTif=({s,w})=>Buffer.from(writeArrayBuffer(Float32Array.from({length:100*100},(_,i)=>(i%100)*2+(99-Math.floor(i/100))*3+(45-w)*50),
      {width:100,height:100,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
        ModelPixelScale:[0.01,0.01,0],ModelTiepoint:[0,0,0,-w,-(s-1),0],GTModelTypeGeoKey:2,GTRasterTypeGeoKey:2,GeographicTypeGeoKey:4326}));
    const demName=({s,w})=>`Copernicus_DSM_COG_30_S${s}_00_W0${w}_00_DEM`;
    const dems=new Map(squares.map(q=>[demName(q),demTif(q)]));
    await page.route(/elevationeuwest\.blob\.core\.windows\.net/,route=>{
      const name=/(Copernicus_DSM_COG_30_S\d+_00_W\d+_00_DEM)/.exec(route.request().url())[1];return serveRange(route,dems.get(name));});
    await page.route(/planetarycomputer\.microsoft\.com\/api\/sas\/v1\/token\/elevationeuwest/,route=>route.fulfill({status:200,
      contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({token:'st=fixture&sig=none','msft:expiry':'2099-01-01T00:00:00Z'})}));
    await page.route(/planetarycomputer\.microsoft\.com\/api\/stac\/v1\/collections\/cop-dem-glo-90\/items/,route=>route.fulfill({status:200,
      contentType:'application/geo+json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'FeatureCollection',links:[],
        features:squares.map(q=>({type:'Feature',id:demName(q),bbox:[-q.w,-q.s,-q.w+1,-q.s+1],geometry:null,
          properties:{datetime:'2021-04-22T00:00:00Z',platform:'TanDEM-X'},
          assets:{data:{href:`https://elevationeuwest.blob.core.windows.net/copernicus-dem/COP90_hh/${demName(q)}.tif`,
            type:'image/tiff; application=geotiff; profile=cloud-optimized',roles:['data']}}}))})}));
  }
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  const built=[];
  for(const [index,workflow] of manual.workflows.entries()){
    // A YEAR OF REAL MODIS FILES takes minutes, not seconds: only that workflow's run gets the long wait, when live.
    // Sample a raster since 0.94.0, which reads the files now; the old widget's name alone gave every live read 2 minutes
    // (found 2026-11-19, the first live export since).
    const reads=process.env.BRAZIL_SATELLITE_LIVE&&workflow.steps.some(x=>['sample_satellite_files_at_points','sample_raster'].includes(x.add));
    built.push(await performManual(page,workflow,reads?{runTimeout:3000_000}:undefined));
    // THE LAG-RESPONSE PLOT (experiment 181), checked as the sixteen-year workflow is built, while its results are the
    // ones shown: five points with their whiskers, the log scale and the line at 1 said on the figure, the lags placed as
    // numbers. It was checked after the last workflow until a sixth was added (2026-12-01).
    if(/Across sixteen years/.test(workflow.name)){
      await page.locator('[data-view="results"]').click();
      await page.locator('#result-tabs [data-output]').filter({hasText:'Rate ratio per °C at each lag'}).click();
      const figure=page.locator('main').first();
      await expect(figure).toContainText('Log scale, so a ratio and its inverse sit equally far from 1',{timeout:30000});
      await expect(figure.locator('svg .mark-symbol path, svg .mark-symbol')).not.toHaveCount(0);
      await page.screenshot({path:'test-results/brazil-lag-response.png'});
    }
    await page.screenshot({path:`test-results/brazil-${index+1}.png`});
    await page.locator('[data-view="workflow"]').click();await page.locator('#tidy-button').click();
    if(index!==1)continue;
    // AFTER A RELOAD the run's tables are gone, and a step's table is one button away: it runs, then shows Before and
    // After. The practitioner, 2026-11-06: Select rows by value and Total within groups had "no before and after".
    await page.reload();
    // The page settles first: a reload re-checks the workflow for half a second, with every control disabled.
    await expect(page.locator('#workflow-state')).not.toContainText('Running',{timeout:30000});
    await page.locator('[data-view="workflow"]').click();
    await page.locator(`.react-flow__node[data-id="${built[1].year}"]`).click();
    // Either the table is already there, from the device's copy re-read on load, or a button runs and shows it. Never a
    // sentence with nothing to press.
    const look=page.locator('#output-quick-look'),runLook=page.locator('#output-run-look:not([disabled])');
    await expect(look.or(runLook)).toBeVisible({timeout:60000});
    if(await runLook.count())await runLook.click();else await look.click();
    await expect(page.locator('#table-viewer')).toBeVisible({timeout:60000});
    await expect(page.locator('#table-viewer')).toContainText('Before');
    await expect(page.locator('#table-viewer')).toContainText('After');
    // BEFORE GREYS WHAT THE SELECTION DROPPED: the doubled week, 2 rows for each of 92 municipalities, outside the
    // range: 184 of 4,876.
    //
    // COUNTED IN THE FILE'S OWN ROWS. This read "368 of 9,752" while the view showed the melted table, one row per
    // value -- 4,876 municipality-weeks times cases and population. From 0.196.0 the view shows the shape the file
    // has, so the note counts what is on the screen: 4,876 rows, and 184 of them greyed, being the week of
    // 2024-12-29 twice over for each of the 92 municipalities. The file really does repeat that week, byte for
    // byte, and both rows are drawn -- a wide view that merged them would hide the doubling this example teaches.
    await page.locator('#table-viewer').getByRole('button',{name:'Before'}).click();
    await expect(page.locator('#table-viewer .table-excluded-note')).toContainText('184 of 4,876 rows greyed: not kept by this step, data_iniSE outside 2023-12-31 to 2024-12-28');
    expect(await page.locator('#table-viewer tr[data-row-excluded]').count()).toBeGreaterThan(0);
    await page.locator('#table-viewer').screenshot({path:'test-results/select-before-greyed.png'});
    await page.locator('#table-viewer').getByRole('button',{name:'Close'}).click();
  }
  // THE MODELS' RESULTS, written out where BRAZIL_RESULTS names a file: the rate ratio per lag is what the example
  // reports, and the exported project keeps no results.
  if(process.env.BRAZIL_RESULTS){
    await page.locator('[data-view="results"]').click();
    const out={};
    for(const tab of await page.locator('#result-tabs [data-output]').all()){
      const label=(await tab.innerText()).replace(/^\S+\s/,'').trim();
      await tab.click();await page.waitForTimeout(300);
      out[label]=await page.locator('main').first().innerText();
    }
    writeFileSync(process.env.BRAZIL_RESULTS,JSON.stringify(out,null,1));
  }
  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Dengue in Rio de Janeiro state'}).first();
  await expect(block).toContainText(`${manual.workflows.length} workflow`);
  if(process.env.BRAZIL_EXPORT){
    const download=page.waitForEvent('download');
    await block.locator('button[data-export-project]').click();
    await (await download).saveAs(process.env.BRAZIL_EXPORT);
  }
});
