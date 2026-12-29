import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {storedArea} from './stored-area.mjs';

/* A STUDY AREA ACROSS A BORDER (0.215). The practitioner, 2026-12-04, routing between adjacent provinces of the DRC and
 * South Sudan: two study areas could be joined through a Polygon layer, but what came out was no longer a study area,
 * so Street network could not take it. The boundary picker took units of one level of one country, and "Use" replaced
 * the area. "Add to the area" keeps what is there and adds the units chosen, from another country or level, each part
 * keeping its own source and licence. Every widget that takes an area then works across the border unchanged. */

const level=(iso,name,licence)=>({boundaryID:`${iso}-ADM1-${iso==='COD'?'11111111':'22222222'}`,boundaryISO:iso,boundaryType:'ADM1',
  boundaryName:name,admUnitCount:'2',meanVertices:'40.0',maxVertices:'41',boundaryYearRepresented:'2020.0',
  boundaryLicense:licence,boundarySource:`${name} source`,gjDownloadURL:`https://example.invalid/${iso}.geojson`});
const blob=(x,y)=>({type:'Polygon',coordinates:[[...Array.from({length:40},(_,i)=>{
  const a=2*Math.PI*i/40,r=0.3*(1+0.2*Math.sin(a*5));return [x+r*Math.cos(a),y+r*Math.sin(a)];}),[x+0.3,y]]]});
const units={COD:[['COD-HU','Haut-Uele',28.5,3.5],['COD-IT','Ituri',29.5,2]],SSD:[['SSD-WE','Western Equatoria',28.5,5],['SSD-CE','Central Equatoria',31,4.5]]};

// Each country's ADM0 record and its simplified outline, for the country outline drawn as context.
const country=iso=>({boundaryID:`${iso}-ADM0-${iso==='COD'?'33333333':'44444444'}`,boundaryISO:iso,boundaryType:'ADM0',
  boundaryName:iso==='COD'?'Democratic Republic of the Congo':'South Sudan',boundaryYearRepresented:'2020.0',
  boundaryLicense:iso==='COD'?'Creative Commons Attribution 3.0 Intergovernmental Organisations':'Open Data Commons Open Database License 1.0',
  boundarySource:`${iso} outline source`,gjDownloadURL:`https://example.invalid/${iso}-adm0.geojson`,
  simplifiedGeometryGeoJSON:`https://example.invalid/${iso}-adm0-simplified.geojson`});
const outlines={COD:{type:'Polygon',coordinates:[[[26,0],[30.5,0],[30.5,4.7],[26,4.7],[26,0]]]},
  SSD:{type:'Polygon',coordinates:[[[27,4.7],[33,4.7],[33,8],[27,8],[27,4.7]]]}};

test.use({serviceWorkers:'block'});

const stub=async page=>{
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\//,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await page.route(/geoboundaries\.org\/api/,r=>{const iso=/\/(COD|SSD)\//.exec(r.request().url())?.[1]??'COD';
    if(/\/ADM0\//.test(r.request().url())){r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(country(iso))});return;}
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(iso==='COD'
      ?level('COD','Democratic Republic of the Congo','Creative Commons Attribution 3.0 Intergovernmental Organisations')
      :level('SSD','South Sudan','Open Data Commons Open Database License 1.0'))});});
  await page.route(/example\.invalid\/(COD|SSD)\.geojson/,r=>{const iso=/(COD|SSD)\.geojson/.exec(r.request().url())[1];
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({features:units[iso].map(([id,name,x,y])=>
      ({properties:{shapeID:id,shapeName:name},geometry:blob(x,y)}))})});});
  await page.route(/example\.invalid\/(COD|SSD)-adm0-simplified/,r=>{const iso=/(COD|SSD)-adm0/.exec(r.request().url())[1];
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({features:[{properties:{},geometry:outlines[iso]}]})});});
};
const open=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=hagelloch');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#workflow-select')).toHaveValue('hagelloch');
  await page.locator('.react-flow__node[data-id="village"]').click();
  await expect(page.locator('#configure-step')).toBeVisible({timeout:45000});
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
};
const taking=page=>async(country,unit)=>{
    await page.locator('#area-iso').fill(country);
    await page.locator('#area-adm').selectOption('ADM1');
    // A level checked again keeps its last list on screen until the new one replaces it: wait for this check's own
    // "units ready", or the unit is chosen from the list about to go.
    await page.locator('#area-boundary-status').evaluate(el=>{el.textContent='';});
    await page.locator('#area-boundary-check').click();
    await expect(page.locator('#area-boundary-status')).toContainText('units ready',{timeout:20000});
    await expect(page.locator('#area-boundary-units')).toBeVisible();
    await expect(page.locator('#area-boundary-pick option')).toHaveCount(2);
    await page.locator('#area-boundary-pick').selectOption({label:unit});
};

test('units from a second country are added to the study area, each with its own source', async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  // Nothing to add to yet: the first units are used, not added.
  await take('Democratic Republic of the Congo','Haut-Uele');
  await expect(page.locator('#area-boundary-add')).toBeHidden();
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Haut-Uele');

  await take('South Sudan','Western Equatoria');
  await expect(page.locator('#area-boundary-add')).toBeVisible();
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Haut-Uele');
  await expect(page.locator('#area-boundary-terms')).toContainText('Western Equatoria');

  await page.locator('#area-dialog #config-apply').click();
  const saved=await storedArea(page);
  expect(saved.geometry.type).toBe('MultiPolygon');
  expect(saved.geometry.coordinates).toHaveLength(2);
  const b=saved.boundary;
  expect(b.levels.map(l=>l.boundaryID)).toEqual(['COD-ADM1-11111111','SSD-ADM1-22222222']);
  expect(b.units.map(u=>[u.name,u.level])).toEqual([['Haut-Uele',0],['Western Equatoria',1]]);
  // Each part's licence is its own level's; the area's names both.
  expect(b.levels[1].licence).toMatch(/Open Database License/);
  expect(b.licence).toMatch(/Intergovernmental/);expect(b.licence).toMatch(/Open Database License/);
  expect(b.unitName).toBe('Haut-Uele, Western Equatoria');
  // Both countries are the area's, as the Inspector says.
  await expect(page.locator('#area-countries-sentence')).toContainText('South Sudan (SSD)');
  await expect(page.locator('#area-countries-sentence')).toContainText('(COD)');
  // Adding the same unit again adds nothing.
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await take('South Sudan','Western Equatoria');
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('already in the area');
  // Nothing chosen is not "already in the area".
  await page.locator('#area-boundary-pick').selectOption([]);
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Select at least one unit');
  expect(errors).toEqual([]);
});

test('a second unit of the same country and level is added too', async({page})=>{
  // Ituri, then North Kivu from the same list (2026-12-04): Add said "Select at least one unit" with North Kivu chosen.
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  await take('Democratic Republic of the Congo','Haut-Uele');
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Haut-Uele');
  await take('Democratic Republic of the Congo','Ituri');
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Haut-Uele, Ituri');
  await page.locator('#area-dialog #config-apply').click();
  const saved=await storedArea(page);
  expect(saved.geometry.coordinates).toHaveLength(2);
  expect(saved.boundary.units.map(u=>u.name)).toEqual(['Haut-Uele','Ituri']);
  expect(saved.boundary.levels).toBeUndefined();
  expect(errors).toEqual([]);
});

/* REMOVED FROM THE AREA (0.215). The practitioner, 2026-12-05: "For study area with selected units we should be able to
 * remove some of what we added if the study ends up being too big." Units could be added and not taken out. Each unit
 * in the area is listed; the ticked ones are removed with every part of theirs, and a level no unit is left from goes
 * with them, its source and licence too. */
test('units are removed from the area, and a level none is left from goes with them', async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  await take('Democratic Republic of the Congo','Haut-Uele');
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-held')).toBeHidden();
  await take('South Sudan','Western Equatoria');
  await page.locator('#area-boundary-add').click();
  await take('Democratic Republic of the Congo','Ituri');
  await page.locator('#area-boundary-add').click();
  const held=page.locator('#area-held');
  await expect(held.locator('label')).toHaveCount(3);
  expect((await held.locator('label').allInnerTexts()).map(t=>t.trim().split(' · ')[0]))
    .toEqual(['Haut-Uele','Western Equatoria','Ituri']);
  // None ticked, then all ticked: neither removes anything.
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Tick the units to remove');
  for(const box of await held.locator('input[type="checkbox"]').all())await box.check();
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('At least one unit stays');
  for(const box of await held.locator('input[type="checkbox"]').all())await box.uncheck();
  await held.getByLabel(/Western Equatoria/).check();
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Haut-Uele, Ituri');
  await expect(page.locator('#area-boundary-terms')).not.toContainText('Western Equatoria');
  await page.locator('#area-dialog #config-apply').click();
  const saved=await storedArea(page);
  expect(saved.geometry.coordinates).toHaveLength(2);
  const b=saved.boundary;
  expect(b.units.map(u=>[u.name,u.level??0])).toEqual([['Haut-Uele',0],['Ituri',0]]);
  expect(b.levels).toBeUndefined();
  expect(b.licence).not.toMatch(/Open Database License/);
  expect(b.unitName).toBe('Haut-Uele, Ituri');
  await expect(page.locator('#area-countries-sentence')).not.toContainText('SSD');
  expect(errors).toEqual([]);
});

/* THE COUNTRY OUTLINE COVERS EVERY COUNTRY OF THE AREA (0.216). Over the COD and SSD border provinces only one country
 * was outlined: the outline was read for the level last picked, so the country the area was started in lost its
 * outline once South Sudan's units were added. Each country the area states is outlined, each with its own licence, and
 * a country whose units are all removed loses its outline. */
test('the country outline covers every country of an area across a border', async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  await take('Democratic Republic of the Congo','Haut-Uele');
  await page.locator('#area-country-outline').check();
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-map')).toHaveAttribute('data-country-outline','drawn',{timeout:20000});
  await take('South Sudan','Western Equatoria');
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Western Equatoria');
  // APPLIED, THE DIALOG IS GONE (cfg-2, 0.237: the standard dialog is removed on close, not kept hidden).
  const kept=async()=>{
    await expect(page.locator('#area-dialog')).toHaveCount(0,{timeout:20000});
    return page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
      .nodes.find(n=>n.type==='study_area').params.countryOutline);};
  await page.locator('#area-dialog #config-apply').click();
  let outline=await kept();
  expect(outline.geometry.type).toBe('MultiPolygon');
  expect(outline.geometry.coordinates).toHaveLength(2);
  expect([outline.provenance,...(outline.others??[])].map(p=>p.boundaryID))
    .toEqual(['COD-ADM0-33333333','SSD-ADM0-44444444']);
  expect(outline.others[0].licence).toMatch(/Open Database License/);
  // South Sudan's unit taken out: its outline goes too.
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await take('Democratic Republic of the Congo','Ituri');
  await page.locator('#area-boundary-add').click();
  await page.locator('#area-held').getByLabel(/Western Equatoria/).check();
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-boundary-terms')).not.toContainText('Western Equatoria');
  await expect(page.locator('#area-feedback')).not.toContainText('Reading the country outline');
  await page.locator('#area-dialog #config-apply').click();
  outline=await kept();
  expect(outline.geometry.type).toBe('Polygon');
  expect(outline.provenance.boundaryID).toBe('COD-ADM0-33333333');
  expect(outline.others).toBeUndefined();
  expect(errors).toEqual([]);
});

/* REOPENED, THE OUTLINE IS KEPT (0.216, Gemini's review of PR #22). The tick box was not set from the area when the
 * dialog opened, so after a reload removing a unit dropped every country's outline, not only the removed one's. */
test('reopened after a reload, removing a country keeps the other country outlined', async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  await take('Democratic Republic of the Congo','Haut-Uele');
  await page.locator('#area-country-outline').check();
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-map')).toHaveAttribute('data-country-outline','drawn',{timeout:20000});
  await take('South Sudan','Western Equatoria');
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Western Equatoria');
  await expect(page.locator('#area-feedback')).not.toContainText('Reading the country outline');
  await page.locator('#area-dialog #config-apply').click();
  // Saved before the page is left: both countries' outlines on the step.
  // Saved before the page is left, in both places a reload of the example reads (the workflow and the example's own copy).
  await expect.poll(()=>page.evaluate(()=>{
    const others=w=>w?.nodes?.find(n=>n.type==='study_area')?.params.countryOutline?.others?.length??0;
    return [others(JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))),
      others(JSON.parse(localStorage.getItem('fieldwork-examples-v1')??'{}').hagelloch)];})).toEqual([1,1]);
  // And the outline of the units, which goes to this device's payload store after the workflow is written.
  await expect.poll(async()=>(await storedArea(page)).geometry?.coordinates?.length??0).toBe(2);
  // A new page on the saved example: the dialog is built afresh, with nothing of the last opening left in it.
  await page.goto('/?example=hagelloch');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="village"]').click();
  // The saved area, not the example's: its countries are on the panel before Configure… opens.
  await expect(page.locator('#inspector-content')).toContainText('South Sudan',{timeout:20000});
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await expect(page.locator('#area-country-outline')).toBeChecked();
  await page.locator('#area-held').getByLabel(/Western Equatoria/).check();
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-boundary-terms')).not.toContainText('Western Equatoria');
  await expect(page.locator('#area-feedback')).not.toContainText('Reading the country outline');
  await page.locator('#area-dialog #config-apply').click();
  // APPLY SAVES ONCE THE OUTLINE IS READ, after the click returns (seen in the gate, 2026-12-15: read at once, under
  // load, the workflow still held the outline from before the removal). Waited for, not read at once.
  const outlineSaved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
    .nodes.find(n=>n.type==='study_area').params.countryOutline);
  await expect.poll(async()=>JSON.stringify((await outlineSaved())?.others??null),{timeout:20000}).toBe('null');
  const outline=await outlineSaved();
  expect(outline?.provenance.boundaryID).toBe('COD-ADM0-33333333');
  expect(outline.others).toBeUndefined();
  expect(errors).toEqual([]);
});

/* APPLY WAITS FOR THE OUTLINE BEING READ (0.219). Removing a unit reads the outline of the countries left again; Apply
 * saved whatever outline it held at that moment, so pressed during the reading it kept the removed country's. Seen as
 * the reload test above failing under the gate's load (0.218, 1 run in 20 alone). Here the reading is held open across
 * the press. */
test('Apply pressed while the remaining country outline is read saves that outline, not the old one', async({page})=>{
  const errors=collectPageErrors(page);
  await stub(page);await open(page);const take=taking(page);
  await take('Democratic Republic of the Congo','Haut-Uele');
  await page.locator('#area-country-outline').check();
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-map')).toHaveAttribute('data-country-outline','drawn',{timeout:20000});
  await take('South Sudan','Western Equatoria');
  await page.locator('#area-boundary-add').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('Western Equatoria');
  await expect(page.locator('#area-feedback')).not.toContainText('Reading the country outline');
  await page.locator('#area-dialog #config-apply').click();
  await expect.poll(async()=>(await storedArea(page)).geometry?.coordinates?.length??0).toBe(2);
  // A new page, so no outline is held yet: the remaining country's is read again, and that reading is held open.
  await page.goto('/?example=hagelloch');await page.waitForSelector('html[data-ready]');
  let release;const held=new Promise(resolve=>{release=resolve;});
  await page.route(/example\.invalid\/COD-adm0-simplified/,async r=>{await held;
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({features:[{properties:{},geometry:outlines.COD}]})});});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="village"]').click();
  await expect(page.locator('#area-countries-sentence')).toContainText('South Sudan',{timeout:20000});
  await page.locator('#configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await page.locator('#area-held').getByLabel(/Western Equatoria/).check();
  await page.locator('#area-boundary-remove').click();
  await expect(page.locator('#area-feedback')).toContainText('Reading the country outline');
  await page.locator('#area-dialog #config-apply').click();
  release();
  await expect.poll(()=>page.evaluate(()=>{const n=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
    .nodes.find(n=>n.type==='study_area').params.countryOutline;return n?{id:n.provenance.boundaryID,others:n.others?.length??0}:null;}),
    {timeout:20000}).toEqual({id:'COD-ADM0-33333333',others:0});
  expect(errors).toEqual([]);
});
