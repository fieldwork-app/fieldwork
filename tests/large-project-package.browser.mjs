import {test,expect,freshContext} from './fixtures.mjs';
import {downloadNetwork} from './network-config.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {payload} from './payload-store.mjs';
import {runOpened} from './run-opened.mjs';

const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
  .nodes.find(n=>n.type==='network_input').params.dataRef);

// The cap this exists to measure: a package could carry 5 MB, set when a workflow could not hold
// much more, and a town-sized street network is several times that. The practitioner, 2026-10-20:
// "we are setting caps that have not met reality yet and this is a DE project to test the limits
// of browser based field operations."
//
// So this carries a graph LARGER THAN THE WHOLE OLD CAP through the encrypted round trip, on a
// real browser, and prints what it cost. The numbers in the source comments come from here.
test.use({serviceWorkers:'block'});
test.describe.configure({timeout:300_000});
const password='test-only long passphrase for a large project';
const NODES=40000;

test('a project holding a graph larger than the old 5 MB cap packages, opens and survives a reload',async({page,browser,baseURL})=>{
  const elements=[];
  // INSIDE THE STUDY AREA IT CLAIMS TO BE IN. The Soho rectangle is -.142..-.128 by
  // 51.509..51.517; this chain used a step that carried it to -0.06, five kilometres past the
  // eastern edge. That was harmless while a download kept whatever the bounding box returned,
  // and stopped being harmless on 2026-10-22 when a downloaded network began to be clipped to
  // the study area plus its download margin. The test is about STORAGE -- a graph larger than
  // the whole localStorage quota -- so the geography only has to be plausible, and now is.
  for(let i=0;i<NODES;i++)elements.push({type:'node',id:i+1,lon:-0.141+i*0.00000025,lat:51.5095+i*0.0000001});
  for(let i=1;i<NODES;i++)elements.push({type:'way',id:1000000+i,nodes:[i,i+1],tags:{highway:'residential'}});
  const body=JSON.stringify({version:0.6,elements});

  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});
  await page.route(/^https:\/\//,route=>route.abort());
  for(const host of ['overpass-api.de','overpass.kumi.systems','overpass.private.coffee'])
    await page.route(`https://${host}/api/status`,route=>
      route.fulfill({body:'Rate limit: 2\n2 slots available now.\n',contentType:'text/plain'}));
  await page.route('https://overpass-api.de/api/interpreter',route=>
    (route.request().postData()||'').includes('node%281%29')
      ?route.fulfill({json:{version:0.6,elements:[]}})
      :route.fulfill({body,contentType:'application/json'}));

  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="network"]').click();
  await downloadNetwork(page,{timeout:120000});
  await expect(page.locator('#inspector-content')).toContainText(`${NODES.toLocaleString("en")} junctions`,{timeout:120000});

  const started=Date.now();
  const pending=page.waitForEvent('download');
  await page.locator('#backup-button').click();await page.locator('#encrypted-export').click();
  await page.locator('#package-password').fill(password);
  await page.locator('#package-confirm').fill(password);
  await page.locator('#package-submit').click();
  const zip=await readFile(await (await pending).path());
  const exportMs=Date.now()-started;
  // Measured 2026-10-20 in Chromium: an 8.17 MB package written in 2.4 s, and opened, verified
  // and saved on a clean device in 1.5 s. The old cap refused this at 5 MB.
  //
  // THE GRAPH is what has to exceed that cap, not the file. Since 2026-10-22 the workflow entry
  // is gzipped before it is packaged -- a street graph compresses about 25 to 1 -- so the same
  // workflow that could never have fitted in localStorage now writes under a megabyte. Asserting
  // on the package size turned that into a failure: the test said "larger than the old cap" and
  // measured the one number compression was supposed to shrink.
  const graphBytes=await page.evaluate(()=>new Promise(resolve=>{
    const open=indexedDB.open('fieldwork',1);
    open.onerror=()=>resolve(0);
    open.onsuccess=()=>{
      const store=open.result.transaction('payloads','readonly').objectStore('payloads');
      const all=store.getAll();
      all.onsuccess=()=>resolve(all.result.reduce((sum,value)=>sum+JSON.stringify(value).length,0));
      all.onerror=()=>resolve(0);
    };
  }));
  console.log(`MEASURED export: ${(graphBytes/1e6).toFixed(2)} MB graph as `
    +`${(zip.length/1e6).toFixed(2)} MB package in ${(exportMs/1000).toFixed(1)} s`);
  assert.ok(graphBytes>5_000_000,
    `the graph is ${graphBytes} bytes, which must exceed the cap the payload store replaces`);
  assert.ok(zip.length<graphBytes,'and the package is smaller than the graph it carries');

  const fresh=await freshContext(browser,{viewport:{width:1280,height:900},baseURL});
  const target=await fresh.newPage();
  try{
    await target.goto('/?example=blank');
    await expect(target.locator('#workflow-state')).toBeVisible({timeout:45000});
    const opened=Date.now();
    await target.locator('#workflow-file').setInputFiles({name:'project.zip',mimeType:'application/zip',buffer:zip});
    await target.locator('#package-password').fill(password);
    await target.locator('#package-submit').click();
    await expect(target.locator('#package-dialog')).toHaveCount(0,{timeout:180000});
    console.log(`MEASURED import: ${((Date.now()-opened)/1000).toFixed(1)} s to decrypt, verify and save`);

    // Read the state rather than clicking the canvas: forty thousand junctions keep WebKit's
    // renderer busy long enough that a click cannot land, and how fast a canvas draws is not what
    // this test is about. What matters is that the graph arrived, is referenced, and survives.
    const landed=await payload(target,await stored(target));
    assert.equal(landed.nodes.length,NODES,'the graph arrived with the package');

    await target.reload();
    await expect(target.locator('#workflow-state')).toBeVisible({timeout:60000});
    const after=await stored(target);
    assert.match(after,/^[0-9a-f]{16,}$/,'the workflow still references its graph after a reload');
    assert.equal((await payload(target,after)).nodes.length,NODES,'and the store still holds it');
  }finally{await fresh.close();}
});
