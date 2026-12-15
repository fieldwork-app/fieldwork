import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';
import {inMapSettings} from './map-settings.mjs';

/** A MAP'S COLOURS AND CLASSES SHOW ON APPLY, NO RUN AGAIN (PR #59's re-review, 2026-12-15). Configure… says "Apply keeps
 *  them; nothing is run again", and the Results figure kept the colours and classes of the last run until the next one;
 *  the colours, put back to the default, stayed as chosen. On Salmonella's Länder, shaded by cases. */
test.use({serviceWorkers:'block'});
const BUNDLE=new URL('../../example-2021-salmonella-germany/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2021-salmonella-germany is not checked out beside this repository.';
const ID='urn:fieldwork:example:salmonella-germany-2021';
const YLGNBU=['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'];
const YLORRD=['#ffffb2','#fecc5c','#fd8d3c','#f03b20','#bd0026'];
const colours=page=>page.locator('#map path[data-catchment]').evaluateAll(ps=>[...new Set(ps.map(p=>(p.getAttribute('fill')||'').toLowerCase()))]);

test('classes and colours applied in Configure… are drawn in Results at once, and the default colours come back',async({page})=>{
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
  const map=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='map_output').id);
  const results=async()=>{await page.locator('[data-view="results"]').click();await page.getByRole('tab',{name:'Cases by federal state'}).click();};
  const configure=async act=>{await page.locator('[data-view="workflow"]').click();await page.locator(`.react-flow__node[data-id="${map}"]`).click();await inMapSettings(page,act);};

  await configure(async d=>{await d.locator('#polygon-ramp').selectOption('YlOrRd');
    await d.locator('#polygon-classes').selectOption('at');
    await d.locator('#polygon-classes-at').fill('10');await d.locator('#polygon-classes-at').dispatchEvent('change');});
  await results();
  await expect(page.locator('#map [data-plot-key="range"]')).toHaveText(['Under 10','10 or more']);
  for(const c of await colours(page))expect(YLORRD).toContain(c);

  await configure(async d=>{await d.locator('#polygon-ramp').selectOption('');});
  await results();
  for(const c of await colours(page))expect(YLGNBU).toContain(c);
  await expect(page.locator('#map [data-plot-key="range"]')).toHaveText(['Under 10','10 or more']);
  expect(errors).toEqual([]);
});
