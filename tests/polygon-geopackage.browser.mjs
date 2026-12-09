import {test,expect} from './fixtures.mjs';
import {geoPackage} from './polygon-geopackage-fixture.mjs';

/** POLYGON LAYER READS A GEOPACKAGE (2026-12-08).
 *
 *  Before this the file input took GeoJSON only, so a GeoPackage of boundaries -- the ordinary GIS deliverable -- could
 *  not be chosen at all. The file here is made up: districts, a second polygon layer of parishes, and a point layer the
 *  dialog must not offer. */

const blank=async page=>{
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
};
const gpkg=()=>{const db=geoPackage({parishes:true}),bytes=Buffer.from(db.export());db.close();return bytes;};

test('a GeoPackage is read through the layer chosen, and the layer is kept with the file',async({page})=>{
  await blank(page);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="polygon_input"]').click();
  await page.locator('.node').filter({hasText:'Polygon layer'}).first().click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#polygon-file')).toHaveAttribute('accept',/\.gpkg/);
  await page.locator('#polygon-file').setInputFiles({name:'boundaries.gpkg',mimeType:'application/geopackage+sqlite3',buffer:gpkg()});

  // Two polygon layers, so a choice; the point layer is not among them. The first is read until another is chosen.
  const choice=page.locator('#polygon-gpkg-layer');
  await expect(choice).toBeVisible({timeout:15000});
  await expect(choice.locator('option')).toHaveText(['districts','parishes']);
  await expect(choice).toHaveValue('districts');
  await choice.selectOption('parishes');
  await page.locator('#polygon-name-field').fill('parish');
  await page.locator('#polygon-name-field').dispatchEvent('change');
  // Each feature's name sits in its own box, where it can be changed.
  await expect(page.getByRole('textbox',{name:'Name for North'})).toHaveValue('North');
  await expect(page.getByRole('textbox',{name:'Name for South'})).toHaveValue('South');

  await page.locator('#config-apply').click();
  await expect(page.locator('#polygon-config')).toHaveCount(0);
  // The Inspector's sentence names the file and its features.
  const sentence=page.locator('#inspector-content .standard-sentence',{hasText:'boundaries.gpkg'});
  await expect(sentence).toBeVisible();
  await expect(sentence).toContainText('2 polygon features');
  const source=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
    .nodes.find(n=>n.type==='polygon_input').params.source);
  expect(source.layer).toBe('parishes');
  expect(source.features).toBe(2);

  // Opened again, the layer held is named beside its file.
  await page.locator('#configure-step').click();
  await expect(page.locator('[data-polygon-held]')).toContainText('layer parishes');
});
