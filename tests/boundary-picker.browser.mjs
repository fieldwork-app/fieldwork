import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {storedArea} from './stored-area.mjs';

// "The study area still does not show geoboundary download" -- the practitioner, 2026-10-17.
// Experiment 14 specified this on 2026-10-06 and its status said jurisdiction selection was
// "not yet implemented"; the research existed and the surface did not.
//
// The API is stubbed here. These responses are what the live service returned on 2026-10-17,
// recorded in docs/research/geoboundaries-probe-2026-10-17.md -- a test that reached the network
// would be measuring their uptime, not this application.
const level=(over={})=>({boundaryID:'COD-ADM3-77481523',boundaryISO:'COD',boundaryType:'ADM3',
  boundaryName:'Democratic Republic of the Congo',admUnitCount:'188',meanVertices:'917.0',
  maxVertices:'9001',boundaryYearRepresented:'2010.0',
  boundaryLicense:'Open Data Commons Open Database License 1.0',
  gjDownloadURL:'https://example.invalid/cod-adm3.geojson',...over});
// Not a rectangle: a committed study area that comes back as four corners would be the bug.
const blob=(x,y)=>({type:'Polygon',coordinates:[[...Array.from({length:40},(_,i)=>{
  const a=2*Math.PI*i/40,r=0.3*(1+0.2*Math.sin(a*5));
  return [x+r*Math.cos(a),y+r*Math.sin(a)];}),[x+0.3,y]]]});

async function stub(page,{levelPayload=level(),units=2}={}){
  // geoBoundaries stubbed here: the held copy is answered with a file not as pinned, so the picker falls back to the stub.
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\//,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await page.route(/geoboundaries\.org\/api/,r=>r.fulfill({
    status:levelPayload?200:404,contentType:'application/json',
    body:JSON.stringify(levelPayload??{})}));
  await page.route(/example\.invalid/,r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify({features:Array.from({length:units},(_,i)=>({
      properties:{shapeID:`COD-${i}`,shapeName:['Rutshuru','Nyiragongo','Masisi'][i]??`Unit ${i}`},
      geometry:blob(29+i,-1-i)}))})}));
}

// THE SERVICE WORKER INTERCEPTS BEFORE PLAYWRIGHT'S ROUTING DOES, in WebKit, so the stubs below
// never applied and the test reached the live API -- which incidentally proved the feature works,
// downloading 189 real COD ADM2 units through the LFS media host, but measured geoBoundaries'
// uptime rather than this application. Blocked for this file only; every other test keeps the
// worker, because offline behaviour is part of what they check.
test.use({serviceWorkers:'block'});

const openArea=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=hagelloch');
  // Clicking a node while the workspace is still restoring leaves the Inspector on its empty
  // state. Measured 2026-10-22: 23 of 24 serial webkit runs passed in about 1.5 s and one timed
  // out, which is the signature of a test racing the application rather than of a defect in it.
  // The same race is noted in version-supersession.browser.mjs.
  //
  // THE WAIT WAS ON THE WRONG SIDE OF THE CLICK, which is why raising its timeout never fixed
  // this: the restore replaces the workflow and clears the selection, so a click that lands
  // before it finishes is thrown away and no later wait can bring it back. On 2026-10-25 it
  // took two tests of a gate at 45 s each, and the failure named it -- the Inspector was still
  // showing the HEAT example's note while the canvas held hagelloch's node, so the click had
  // gone to the workspace being replaced. Wait for the restore to settle, then click.
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#workflow-select')).toHaveValue('hagelloch');
  await page.locator('.react-flow__node[data-id="village"]').click();
  await expect(page.locator('#inspector-content'))
    .not.toContainText('Choose a step to inspect',{timeout:45000});
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
};

test('a study area can be chosen from administrative boundaries',async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);
  await openArea(page);
  // A NAME, not a code. "Considering low friction, why do we not use a country dropdown or a
  // predictive entry selector?" -- choosing the country is a judgment; remembering that the DRC
  // is COD is a lookup.
  // 230 countries by geoBoundaries' names, and 31 more names from the country alias table where another source names
  // them differently ("South Korea", 2026-11-13).
  await expect(page.locator('#area-iso-options option')).toHaveCount(263); // 261 countries and names, the world's countries (0.210), and for a world map (0.214)
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-adm').selectOption('ADM3');
  await page.locator('#area-boundary-check').click();

  // The SIZE is shown before the shapes are downloaded: that is what the metadata endpoint is
  // for, and what makes "only the boundaries we need" possible.
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:20000});
  // The size STAYS on screen: a message replaced the moment the download finishes is one the
  // practitioner may never read, and the size is what makes the choice a decision.
  await expect(page.locator('#area-boundary-terms')).toContainText('917 vertices each on average');
  await expect(page.locator('#area-boundary-terms')).toContainText('of 188 ADM3 units');

  // A SHARE-ALIKE LICENCE SAYS SO. The project's own records called geoBoundaries
  // "attribution obligation only"; the DRC levels are ODbL.
  await expect(page.locator('#area-boundary-terms')).toContainText('SHARE-ALIKE');
  // And the vintage, normalised from the "2010.0" the service really returns.
  await expect(page.locator('#area-boundary-terms')).toContainText('represents 2010');

  // The dialog has to ADMIT the selection. It wrote this summary once with a hard-coded empty
  // list, so it read "0 of 189 ADM2 units" however many were chosen -- the dialog denying a
  // selection it had in fact registered. The practitioner, 2026-10-18: "This selection does not
  // work even if offered."
  await expect(page.locator('#area-boundary-terms')).toContainText('none chosen yet');

  // THE MAP FOLLOWS THE CHOICE. "if I select the country the map should go there, and if I
  // select an ADM unit, the map should go there, less friction." The dialog could otherwise sit
  // over Gaborone while units in the DRC were being picked.
  const lookingAt=()=>page.locator('#area-map').getAttribute('data-looking-at');
  // The map goes to the COUNTRY as soon as its units are known, rather than staying at the
  // default view over Gaborone.
  const country=(await lookingAt()).split(',').map(Number);
  expect(country[0],'west of the country extent').toBeGreaterThan(28);
  expect(country[0]).toBeLessThan(31);

  await page.locator('#area-boundary-pick').selectOption([{index:0}]);
  // And to the UNIT when one is chosen: a tighter extent inside the country's.
  const unit=(await lookingAt()).split(',').map(Number);
  expect(unit[2]-unit[0],'the unit is narrower than the whole level')
    .toBeLessThan(country[2]-country[0]);
  expect(unit[0]).toBeGreaterThanOrEqual(country[0]);
  await expect(page.locator('#area-boundary-terms')).toContainText('1 of');
  // Named, not just counted: Bunia (a city) sits beside Irumu (a territory a hundred times
  // larger) under the same ADM2 label, so a count does not say which was chosen.
  await expect(page.locator('#area-boundary-terms')).toContainText('Rutshuru');

  // ONE unit commits its OWN OUTLINE. "Selecting Bunia gave me a square not the jurisdictional
  // polygon" -- a bounding box includes ground in no jurisdiction at all.
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Rutshuru');
  await expect(page.locator('#area-boundary-terms')).toContainText('as published');
  await expect(page.locator('#area-boundary-terms')).toContainText('COD-ADM3-77481523');

  // The chosen units became the study area, and it can be applied like any other.
  await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();
  await page.locator('#area-dialog #config-apply').click();
  const saved=await storedArea(page);
  // AN ACQUIRED OUTLINE IS KEPT IN THE PAYLOAD STORE, not in the saved workflow (2026-11-05).
  expect(saved.fromStore).toBe(true);
  expect(saved.geometry.type).toBe('Polygon');
  // The shape, not a box: 40 vertices went in and a rectangle has four. And AS PUBLISHED --
  // every vertex the source gave, none thinned to meet a count. The practitioner, 2026-10-18:
  // "we want to admit polygons as long as they do not overrun memory."
  expect(saved.geometry.coordinates[0].length).toBe(41);
  expect(saved.selectionMode).toBe('polygon');
  expect(errors).toEqual([]);
});

test('a level a country does not publish is an answer, not a failure',async({page})=>{
  const errors=collectPageErrors(page);
  // NGA and BRA really return nothing at ADM3. A picker cannot assume a hierarchy depth.
  await stub(page,{levelPayload:null});
  await openArea(page);
  await page.locator('#area-iso').fill('Nigeria');
  await page.locator('#area-adm').selectOption('ADM3');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-status'))
    .toContainText('Nigeria (NGA) publishes no ADM3',{timeout:20000});
  await expect(page.locator('#area-boundary-units')).toBeHidden();
  expect(errors).toEqual([]);
});

test('a permissive level does not warn about share-alike',async({page})=>{
  await stub(page,{levelPayload:level({boundaryISO:'UGA',boundaryType:'ADM3',
    boundaryLicense:'CC0 1.0 Universal (CC0 1.0)',boundaryYearRepresented:'2020',
    admUnitCount:'137',boundaryID:'UGA-ADM3-73843447'})});
  await openArea(page);
  await page.locator('#area-iso').fill('Uganda');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('CC0',{timeout:20000});
  await expect(page.locator('#area-boundary-terms')).not.toContainText('SHARE-ALIKE');
});

test('a country name inside another names the near miss rather than resolving in silence',async({page})=>{
  await stub(page,{levelPayload:level({boundaryISO:'COG',boundaryName:'Congo'})});
  await openArea(page);
  // "Congo" IS the Republic of the Congo, so resolving it is correct -- and somebody who meant
  // the Democratic Republic of the Congo must see that before downloading a boundary a thousand
  // kilometres from their outbreak. Experiment 47's warning, in the one case that matters here.
  await page.locator('#area-iso').fill('Congo');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-status'))
    .toContainText('Democratic Republic of the Congo also match',{timeout:20000});
});

test('an ambiguous entry refuses rather than guessing',async({page})=>{
  await stub(page);
  await openArea(page);
  await page.locator('#area-iso').fill('United');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-status')).toContainText('No single country matches');
});

test('several units are several parts, each as published, and never a bounding box',async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page,{units:3});
  await openArea(page);
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:20000});
  await page.locator('#area-boundary-pick').selectOption([{index:0},{index:1}]);
  await page.locator('#area-boundary-use').click();

  // They used to collapse to "A BOUNDING BOX AROUND 2 UNITS, not their outlines" -- honest, but a
  // shape belonging to neither, and only ever because a study area could hold one polygon.
  await expect(page.locator('#area-boundary-terms')).toContainText('2 outlines as published');
  await expect(page.locator('#area-boundary-terms')).not.toContainText('BOUNDING BOX');

  const map=page.locator('#area-map');
  await expect(map).toHaveAttribute('data-drawn-parts','2');
  // Fitted to both, each is large enough to draw as itself.
  await expect(map).toHaveAttribute('data-drawn-pins','0');

  // ZOOMED OUT, an outline a few pixels across is a dot that merely looks like a measurement, so
  // a pin stands for it instead. The practitioner, 2026-10-18: "the polygons will likely be too
  // small for a zoomed out view and hence it will be a global view zoomed out with pins on the
  // centroids of the study area. When zoomed in on one, we can show the polygon."
  for(let i=0;i<6;i++)await page.locator('.leaflet-control-zoom-out').click();
  await expect(map).toHaveAttribute('data-drawn-pins','2');
  await expect(map).toHaveAttribute('data-drawn-parts','2','nothing is dropped, only drawn differently');

  // And back: zooming in restores the boundaries themselves.
  for(let i=0;i<6;i++)await page.locator('.leaflet-control-zoom-in').click();
  await expect(map).toHaveAttribute('data-drawn-pins','0');

  await page.locator('#area-dialog #config-apply').click();
  const geometry=(await storedArea(page)).geometry;
  expect(geometry.type).toBe('MultiPolygon');
  expect(geometry.coordinates.length).toBe(2);
  expect(geometry.coordinates[0][0].length).toBe(41,'as published, not thinned');
  expect(errors).toEqual([]);
});

// "If it's a jurisdictional polygon as a study area, I don't think we should make the vertices
// draggable. That would be changing the shape, provenance and authoritativeness of the polygon."
//
// The unit in this stub carries 40 vertices -- far below any performance limit -- so this pins
// the PRINCIPLE rather than the size: whose shape it is, not how many points it has.
test('an acquired jurisdiction carries no drag handles, and says why',async({page})=>{
  await stub(page);
  await openArea(page);
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:30000});
  await page.locator('#area-boundary-pick').selectOption({index:0});
  await page.locator('#area-boundary-use').click();

  await expect(page.locator('#area-summary')).toContainText('as published');
  await expect(page.locator('#area-summary')).toContainText('not editable by hand');
  await expect(page.locator('#area-feedback')).toContainText('cannot be dragged');
  await expect(page.locator('.area-vertex')).toHaveCount(0);
  // The outline is still drawn, and still applies.
  await expect(page.locator('#area-map')).toHaveAttribute('data-drawn-parts','1');
  await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();
});

test('a shape you drew yourself is still editable by its vertices',async({page})=>{
  await openArea(page);
  await page.locator('[data-draw="bbox"]').click();
  const map=page.locator('#area-map');
  await map.click({position:{x:120,y:120}});
  await map.click({position:{x:260,y:230}});
  await expect(page.locator('.area-vertex')).toHaveCount(2);
  await expect(page.locator('#area-feedback')).not.toContainText('cannot be dragged');
});

// UGANDA AT ADM0, 2026-11-05: *"I picked Uganda and ADM0 and nothing showed up on the dialog map."* Its outline is 48
// parts and 1.4 MB; the dialog refused it against a 1 MB budget sized for localStorage, said so in a muted line, and
// would have kept only the mainland had it fitted. Stubbed with a country of the same shape: one unit, a mainland past
// the old budget and two islands.
test('a whole country of several parts, past the old 1 MB budget, is applied with every part and survives a reload',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const ringOf=(n,x,y,r)=>{const pts=Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)];});return [...pts,pts[0]];};
  const country={type:'MultiPolygon',coordinates:[[ringOf(36000,32.5,1.5,2)],[ringOf(300,29.5,-0.8,0.1)],[ringOf(200,29.8,-1.0,0.08)]]};
  // geoBoundaries stubbed here: the held copy is answered with a file not as pinned, so the picker falls back to the stub.
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\//,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await page.route(/geoboundaries\.org\/api/,r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify(level({boundaryID:'UGA-ADM0-62106908',boundaryISO:'UGA',boundaryType:'ADM0',boundaryName:'Uganda',
      admUnitCount:'1',meanVertices:'43116.0',maxVertices:'43116',gjDownloadURL:'https://example.invalid/uga-adm0.geojson'}))}));
  await page.route(/example\.invalid/,r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify({features:[{properties:{shapeID:'UGA-0',shapeName:'Uganda'},geometry:country}]})}));
  await openArea(page);
  await page.locator('#area-iso').fill('Uganda');
  await page.locator('#area-adm').selectOption('ADM0');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:30000});
  await page.locator('#area-boundary-pick').selectOption([{index:0}]);
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('3 separate parts, all carried',{timeout:30000});
  await expect(page.locator('#area-boundary-terms')).not.toContainText('budget');
  await expect(page.locator('#area-map')).toHaveAttribute('data-drawn-parts','3');
  await page.locator('#area-dialog #config-apply').click();
  await expect(page.locator('#area-dialog')).toBeHidden({timeout:60000});
  const saved=await storedArea(page);
  expect(saved.fromStore).toBe(true);
  expect(saved.geometry.type).toBe('MultiPolygon');
  expect(saved.geometry.coordinates.length).toBe(3);
  expect(JSON.stringify(saved.geometry).length).toBeGreaterThan(1048576);
  // The saved workflow holds the reference, not the 1.4 MB.
  const inline=await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1').length);
  expect(inline).toBeLessThan(200000);
  // And it comes back after a reload.
  await page.reload();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="village"]').click();
  await expect(page.locator('#inspector-content')).toContainText('Uganda',{timeout:45000});
  expect((await storedArea(page)).geometry.coordinates.length).toBe(3);
  expect(errors).toEqual([]);
});

test('a refused outline is said in the dialog\'s status line, not only under the unit list',async({page})=>{
  const errors=collectPageErrors(page);
  // Off the globe: latitude 95. A bow tie was refused here until 2026-12-01, when an outline taken as published stopped
  // being held to a drawn outline's checks (the practitioner's choice); one off the globe is still refused.
  const bowtie={type:'Polygon',coordinates:[[[30,90],[31,90],[31,95],[30,95],[30,90]]]};
  // geoBoundaries stubbed here: the held copy is answered with a file not as pinned, so the picker falls back to the stub.
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\//,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await page.route(/geoboundaries\.org\/api/,r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify(level({boundaryISO:'UGA',boundaryType:'ADM0',boundaryName:'Uganda',admUnitCount:'1',
      gjDownloadURL:'https://example.invalid/bowtie.geojson'}))}));
  await page.route(/example\.invalid/,r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify({features:[{properties:{shapeID:'X-0',shapeName:'Crossed'},geometry:bowtie}]})}));
  await openArea(page);
  await page.locator('#area-iso').fill('Uganda');
  await page.locator('#area-adm').selectOption('ADM0');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:20000});
  await page.locator('#area-boundary-pick').selectOption([{index:0}]);
  await page.locator('#area-boundary-use').click();
  const feedback=page.locator('#area-feedback');
  await expect(feedback).toContainText('Crossed:');
  await expect(feedback).toHaveAttribute('role','alert');
  await expect(page.locator('#area-boundary-terms')).toContainText('Crossed:');
  expect(errors).toEqual([]);
});

/** A LEVEL FIELDWORK HOLDS IS READ FROM THE BOUNDARIES REPOSITORY (2026-11-20): DR Congo's 26 provinces, from the pinned
 *  parts, each checked by digest; geoBoundaries is never asked. */
import {answerFromRecordedCopies} from './recorded-copies.mjs';
import {readFileSync as readPinned} from 'node:fs';
test('a held level is read from the boundaries Fieldwork holds, and geoBoundaries is not asked',async({page})=>{
  const errors=collectPageErrors(page);
  const held=JSON.parse(readPinned(new URL('../examples/boundaries/catalogue.json',import.meta.url),'utf8'));
  await answerFromRecordedCopies(page);
  const asked=[];page.on('request',r=>{if(/geoboundaries\.org|wmgeolab/.test(r.url()))asked.push(r.url());});
  await openArea(page);
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-adm').selectOption('ADM1');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:60000});
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(26);
  expect(asked).toEqual([]);
  await page.locator('#area-boundary-pick').selectOption([{index:0}]);
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-dialog #config-apply').click();
  await expect.poll(async()=>(await storedArea(page)).boundary?.retrievedFrom,{timeout:30000}).toBe(`${held.raw}COD/ADM1/parts/`);
  expect(errors).toEqual([]);
});

// A SECOND STUDY AREA STARTS THE PICKER EMPTY (2026-11-22). The dialog is reused, and the first area's country, units and
// terms stayed on screen with none of the state behind them: a unit chosen there belonged to no level, so Use answered
// "Select at least one unit". Found by the practitioner adding Rwanda after South Sudan, DR Congo and Uganda.
test('a second study area opens with an empty picker, and its own units apply',async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);
  await openArea(page);
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-adm').selectOption('ADM3');
  await page.locator('#area-boundary-check').click();
  await page.locator('#area-boundary-pick').selectOption([{index:0}]);
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-dialog #config-apply').click();
  await expect(page.locator('#area-dialog')).toHaveCount(0);
  // The second area, added and opened.
  const before=await page.locator('.react-flow__node').count();
  await page.locator('#node-library [data-add="study_area"]').click();
  await expect(page.locator('.react-flow__node')).toHaveCount(before+1);
  await page.locator('.react-flow__node').nth(before).click();
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(0);
  await expect(page.locator('#area-boundary-units')).toBeHidden();
  await expect(page.locator('#area-iso')).toHaveValue('');
  await expect(page.locator('#area-boundary-terms')).toHaveText('');
  await page.locator('#area-iso').fill('Democratic Republic of the Congo');
  await page.locator('#area-adm').selectOption('ADM3');
  await page.locator('#area-boundary-check').click();
  await page.locator('#area-boundary-pick').selectOption([{index:1}]);
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Nyiragongo');
  await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();
  await page.locator('#area-dialog #config-apply').click();
  await expect(page.locator('.react-flow__node').nth(before)).not.toContainText('Not configured');
  expect(errors).toEqual([]);
});

// THE WORLD'S COUNTRIES (0.210, the open-access example's map). One choice in the picker, read from both held levels,
// ALL/ADM0 and ALL/ADM0-share-alike; each country keeps its ISO code, so a table of country codes joins to it.
test('the world\'s countries are one choice, read from the boundaries Fieldwork holds, each country with its code',async({page})=>{
  const errors=collectPageErrors(page);
  await answerFromRecordedCopies(page);
  const asked=[];page.on('request',r=>{if(/geoboundaries\.org|wmgeolab/.test(r.url()))asked.push(r.url());});
  await openArea(page);
  await page.locator('#area-iso').fill("The world's countries");
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:120000});
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(233);
  await expect(page.locator('#area-adm')).toHaveValue('ADM0');
  expect(asked).toEqual([]);
  await page.locator('#area-boundary-pick').selectOption([{label:'Republic of Kenya'}]);
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-dialog #config-apply').click();
  // Every part of Kenya, its islands too, carries Kenya's code.
  await expect.poll(async()=>[...new Set((await storedArea(page)).boundary?.units?.map(u=>u.code)??[])],{timeout:30000}).toEqual(['KEN']);
  expect(errors).toEqual([]);
});

// FOR A WORLD MAP (the practitioner, 2026-12-04): Natural Earth's 1:50m countries, its own choice, read from the boundaries
// Fieldwork holds; the study area says its outlines were drawn for a map at that scale.
test('the world\'s countries for a world map are Natural Earth\'s, read from the boundaries Fieldwork holds, and say so',async({page})=>{
  const errors=collectPageErrors(page);
  await answerFromRecordedCopies(page);
  const asked=[];page.on('request',r=>{if(/geoboundaries\.org|wmgeolab/.test(r.url()))asked.push(r.url());});
  await openArea(page);
  await page.locator('#area-iso').fill("The world's countries, for a world map");
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(248,{timeout:120000});
  expect(asked).toEqual([]);
  await page.locator('#area-boundary-pick').selectOption([{label:'Kenya'},{label:'Singapore'}]);
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-dialog #config-apply').click();
  await expect.poll(async()=>[...new Set((await storedArea(page)).boundary?.units?.map(u=>u.code)??[])].sort(),{timeout:30000}).toEqual(['KEN','SGP']);
  expect((await storedArea(page)).boundary.cartographic).toEqual({scale:'1:50m'});
  expect(errors).toEqual([]);
});

// AS PUBLISHED (the practitioner, 2026-12-01): the United States crosses the antimeridian, and Indonesia's simplified
// outline has edges that cross; both were refused as a drawn outline is. Taken as published, they apply.
test('countries published across the antimeridian, or with crossing edges, are taken as published',async({page})=>{
  const errors=collectPageErrors(page);
  await answerFromRecordedCopies(page);
  await openArea(page);
  await page.locator('#area-iso').fill("The world's countries");
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(233,{timeout:120000});
  const us=await page.locator('#area-boundary-pick option',{hasText:/^United States$/}).first().getAttribute('value');
  const id=await page.locator('#area-boundary-pick option',{hasText:/Indonesia/}).first().getAttribute('value');
  await page.locator('#area-boundary-pick').selectOption([us,id]);
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-feedback')).not.toContainText('antimeridian');
  await page.locator('#area-dialog #config-apply').click();
  await expect.poll(async()=>[...new Set((await storedArea(page)).boundary?.units?.map(u=>u.code)??[])].sort(),{timeout:60000}).toEqual(['IDN','USA']);
  expect(errors).toEqual([]);
});
