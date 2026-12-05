import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** OVERTURE AND MICROSOFT AS WAYS IN (0.215). Street network's Configure… offers Overture Maps transportation, read by
 *  range, and Microsoft's road detections, a file on this device. Overture's catalogue is stubbed here, so nothing
 *  leaves the test. */
test.use({serviceWorkers:'block'});
const row=coords=>`GBR\t${JSON.stringify({type:'Feature',geometry:{type:'LineString',coordinates:coords},properties:{WidthMeters:'7',CountryCode:'GBR'}})}`;

async function openNetwork(page){
  await page.goto('/?example=snow-isochrone');
  await expect(page.locator('#workflow-state')).toContainText(/Ready to run|Run complete/,{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="network"]').click();
  await page.locator('#inspector-content #configure-step').click();
  return page.locator('#network-config');
}

test('a road detections file is read in Configure…, kept on Apply, and says what a detection is',async({page})=>{
  const errors=collectPageErrors(page);
  const dialog=await openNetwork(page);
  await dialog.locator('#network-input-method').selectOption('detections');
  await expect(dialog).toContainText('both modes read the same roads, both ways');
  await expect(dialog.locator('a[href="https://github.com/microsoft/RoadDetections"]')).toBeVisible();
  const tsv=[row([[-0.1365,51.5133],[-0.1360,51.5133],[-0.1355,51.5133]]),row([[-0.1360,51.5133],[-0.1360,51.5128]]),row([[10,10],[10.1,10]])].join('\n');
  await dialog.locator('#network-detections').setInputFiles({name:'Western_Europe.tsv',mimeType:'text/tab-separated-values',buffer:Buffer.from(tsv)});
  await expect(dialog.locator('[data-network-acquired]')).toContainText('4 junctions and 6 directed streets read from the road detections');
  await dialog.locator('#config-apply').click();
  const panel=page.locator('#inspector-content');
  await expect(panel).toContainText('4 junctions and 6 directed streets, saved on this step');
  await expect(panel).toContainText('Microsoft road detections, read from Western_Europe.tsv');
  await expect(panel).toContainText(/read \d{4}-\d{2}-\d{2}T/);
  await expect(panel).not.toContainText('Downloaded for');
  expect(errors).toEqual([]);
});

test('Overture is found through its catalogue, and an area no file covers is said in the dialog',async({page})=>{
  const asked=[];
  await page.route('https://stac.overturemaps.org/**',route=>{const url=route.request().url();asked.push(url);
    if(url.endsWith('/catalog.json'))return route.fulfill({json:{latest:'2026-11-18.0'}});
    if(url.endsWith('/transportation/segment/collection.json'))return route.fulfill({json:{extent:{spatial:{bbox:[[-180,-85,180,85],[100,0,110,10]]}},links:[{rel:'item',href:'./00000/00000.json'}]}});
    return route.fulfill({status:404,body:''});});
  const dialog=await openNetwork(page);
  await dialog.locator('#network-input-method').selectOption('overture');
  await expect(dialog.locator('#network-travel-mode')).toBeVisible();
  await dialog.locator('#read-overture').click();
  await expect(dialog.locator('#network-act-failure')).toContainText('No Overture 2026-11-18.0 road file covers this study area.');
  expect(asked).toEqual(['https://stac.overturemaps.org/catalog.json','https://stac.overturemaps.org/2026-11-18.0/transportation/segment/collection.json']);
  await dialog.locator('#config-cancel').click();
  // The step is unchanged. Its release notes, under Learn and record, name Overture as a way in.
  for(const section of ['settings','result'])
    await expect(page.locator(`#inspector-content [data-standard-section="${section}"]`)).not.toContainText('Overture');
  await expect(page.locator('#inspector-content [data-standard-section="result"]')).toContainText('junctions');
});
