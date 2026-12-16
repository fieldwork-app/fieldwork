import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';
import {inMapSettings} from './map-settings.mjs';

/** THE COLOURS A VALUE IS SHADED IN, CHOSEN ON THE MAP (2026-12-09). The practitioner, on the Brazil example: *"Map
 *  configure dialog does not offer options for color hue for example YlOrRd for ground temperature."* On Salmonella's
 *  Länder, shaded by cases: Yellow to red chosen in Configure…, kept in the Map's params, and drawn on the figure, in
 *  its key and on the interactive map. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2021-salmonella-germany/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2021-salmonella-germany is not checked out beside this repository.';
const ID='urn:fieldwork:example:salmonella-germany-2021';
// SALMONELLA'S LÄNDER ARE IN FOUR CLASSES (tied values merged), so since Map 0.65.0 (2026-12-15) they are drawn in
// ColorBrewer's four-class colours, not four of the five.
import {COLORBREWER} from '../build/presentation.js';
const YLGNBU=[...COLORBREWER.YlGnBu[4]];
const YLORRD=[...COLORBREWER.YlOrRd[4]];
const colours=(page,selector,attr)=>page.locator(selector).evaluateAll((ps,a)=>[...new Set(ps.map(p=>(p.getAttribute(a)||'').toLowerCase()))],attr);

test('a value shaded yellow to red, as chosen in Configure, on the figure, its key and the interactive map',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(240000);
  const errors=collectPageErrors(page);
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2021-salmonella-germany\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
  await page.route(/tile\.openstreetmap\.org/,r=>r.abort());
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  const option=page.locator('#workflow-select option',{hasText:'Where did the cases live?'});
  await page.locator('#workflow-select').selectOption(await option.getAttribute('value'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Cases by federal state'}).click();
  // LEFT ALONE, YlGnBu, as before.
  const before=await colours(page,'#map path[data-catchment]','fill');
  expect(before.length).toBeGreaterThan(1);
  for(const c of before)expect(YLGNBU).toContain(c);

  await page.locator('[data-view="workflow"]').click();
  const map=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='map_output').id);
  await page.locator(`.react-flow__node[data-id="${map}"]`).click();
  await inMapSettings(page,async d=>{
    await expect(d.locator('#polygon-ramp option')).toHaveText(['Yellow to blue (YlGnBu), or the layer\u2019s own','Yellow to red (YlOrRd)','Viridis','Blues']);
    await d.locator('#polygon-ramp').selectOption('YlOrRd');});
  const params=await page.evaluate(id=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id===id).params,map);
  expect(params.polygonRamp).toBe('YlOrRd');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Cases by federal state'}).click();
  const after=await colours(page,'#map path[data-catchment]','fill');
  expect(after.length).toBe(before.length);
  for(const c of after)expect(YLORRD).toContain(c);
  // THE KEY NAMES THE SAME COLOURS.
  const figure=(await page.locator('#map').innerHTML()).toLowerCase();
  for(const c of after)expect(figure.split(c).length-1).toBeGreaterThan(1);
  for(const c of YLGNBU.slice(1))expect(figure).not.toContain(c);

  // THE INTERACTIVE MAP, the same colours.
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${map}"]`).click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Cases by federal state'}).click();
  await expect(page.locator('#catchment-map-host .leaflet-container')).toBeVisible();
  const live=(await colours(page,'#catchment-map-host path.leaflet-interactive','fill')).filter(c=>c&&c!=='none');
  expect(live.length).toBeGreaterThan(1);
  for(const c of YLORRD.filter(c=>after.includes(c)))expect(live).toContain(c);
  for(const c of YLGNBU.slice(1))expect(live).not.toContain(c);
  expect(errors).toEqual([]);
});

/** CLASSES CHOSEN ON THE MAP (0.231 items 2 and 4, experiment 256): at values given, such as a line a reader asks
 *  about, and diverging at a centre. On Salmonella's Länder, shaded by cases, split at 10 cases. */
test('classes at a value given, chosen in Configure, on the figure, its key and the interactive map; diverging asks its centre',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(240000);
  const errors=collectPageErrors(page);
  const bundle=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2021-salmonella-germany\/[^/]+\/fieldwork-project\.json\.gz/,r=>r.fulfill({status:200,body:bundle}));
  await page.route(/tile\.openstreetmap\.org/,r=>r.abort());
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  const option=page.locator('#workflow-select option',{hasText:'Where did the cases live?'});
  await page.locator('#workflow-select').selectOption(await option.getAttribute('value'));
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')??'{"nodes":[]}').nodes.some(n=>n.type==='map_output'))).toBe(true);
  const map=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='map_output').id);
  await page.locator(`.react-flow__node[data-id="${map}"]`).click();
  await inMapSettings(page,async d=>{
    await expect(d.locator('#polygon-classes option')).toHaveText(['Quantiles: about as many areas in each','Equal steps from lowest to highest',
      'At values I give','Diverging at a value: blue below, red above (RdBu, colour-blind safe)']);
    // DIVERGING ASKS ITS CENTRE, 0 to start.
    await d.locator('#polygon-classes').selectOption('diverging');
    await expect(d.locator('#polygon-centre')).toHaveValue('0');
    await d.locator('#polygon-classes').selectOption('at');
    await expect(d.locator('#polygon-centre')).toHaveCount(0);
    await d.locator('#polygon-classes-at').fill('10');await d.locator('#polygon-classes-at').dispatchEvent('change');});
  const params=await page.evaluate(id=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id===id).params,map);
  expect(params.polygonClasses).toEqual({by:'at',at:[10]});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Cases by federal state'}).click();
  await expect(page.locator('#map [data-plot-key="range"]')).toHaveText(['Under 10','10 or more']);
  await expect(page.locator('#map [data-plot-key="line"]')).toContainText('2 classes at 10, as given, a value at one in the class above');
  // THE INTERACTIVE MAP'S LEGEND, the same classes.
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`.react-flow__node[data-id="${map}"]`).click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('[data-view="results"]').click();
  await page.getByRole('tab',{name:'Cases by federal state'}).click();
  const legend=page.locator('#catchment-map-host .map-class-legend');
  await expect(legend.locator('.map-class-edges span')).toHaveText(['Under 10','10 or more']);
  await expect(legend).toContainText('2 classes at 10');
  expect(errors).toEqual([]);
});
