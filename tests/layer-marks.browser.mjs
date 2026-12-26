import {test,expect} from './fixtures.mjs';
import {inMapSettings} from './map-settings.mjs';

// The mark was NAMED and not DRAWN. After one overlay per source arrived, the layer control said
// "Find health facilities (square)", the receipt asserted fw:mark "square", and every point on the
// map was still a Leaflet circleMarker: the channel existed in the label and in the N3 and nowhere
// a reader could see it. The legend had the matching fault -- it listed three spatial relations in
// three hues, which is the encoding hue carried BEFORE it was given to the layer.
test('a chosen mark is drawn on the map and shown in the legend',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=hagelloch');
  // READY BEFORE RUN: on WebKit a press before the page is ready was lost and the state stayed Ready to run (verify, 2026-12-26).
  await page.waitForSelector('html[data-ready]');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});

  await page.locator('[data-view="results"]').click();
  const drawn=page.locator('.leaflet-marker-icon, .leaflet-interactive');
  const asCircles=await drawn.count();
  expect(asCircles).toBeGreaterThan(0);

  // The first layer's default mark is a circle, and it is drawn as a mark like every other one:
  // a circleMarker has a single stroke, which cannot be both the dark halo and the layer hue.
  //
  // THE CONTROL NAMES THE LAYER, NOT THE SHAPE. This asserted "(circle)" until 2026-10-30, and
  // had been failing since 879d56c on 2026-10-29, which gave a layer the name the practitioner
  // owns in Manage layers instead of composing one from the label and the shape. That was the
  // point of this test's original defect read backwards: the shape belonged in the label only
  // while it was missing from the map. It is drawn now -- which is what the assertions below
  // check -- and the figure's key carries the symbol itself, so naming it again in a checkbox
  // would be the third place to keep in step.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet .leaflet-control-layers-list'))
    .toContainText('Hagelloch, 1861');
  await expect(page.locator('.catchment-leaflet .leaflet-control-layers-list'))
    .not.toContainText('(circle)');
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-point-mark')).toHaveCount(asCircles);
  // Every mark carries the halo: a dark path drawn first and wider than the coloured one, so the
  // symbol reads over a terrain basemap.
  await page.locator('[data-view="results"]').click();
  const halo=page.locator('.catchment-point-mark svg path').first();
  expect(await halo.getAttribute('stroke')).toBe('#1A1A1A');
  expect(Number(await halo.getAttribute('stroke-width'))).toBeGreaterThan(2);
  // And it can be switched off, for a pale ground or a printed figure.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,d=>d.locator('#map-halo-toggle').uncheck());
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  const bare=page.locator('.catchment-point-mark svg path').first();
  expect(await bare.getAttribute('stroke')).not.toBe('#1A1A1A');
  await page.locator('[data-view="results"]').click();
  expect(await page.locator('.catchment-point-mark').first().locator('path').count()).toBe(1);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,d=>d.locator('#map-halo-toggle').check());
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});

  await inMapSettings(page,async d=>{
    const mark=d.locator('[data-layer-mark]').first();
    await expect(mark).toHaveCount(1);
    await mark.selectOption('star');
  });
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});

  // Every point that was a circle is now a star: the same points, drawn with the chosen mark.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-point-mark')).toHaveCount(asCircles);
  // And the control still names the layer rather than the new shape, for the reason above: the
  // mark changed, and the checkbox is not where that is reported. The ten-point path below and
  // the figure's key are.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet .leaflet-control-layers-list'))
    .not.toContainText('(star)');
  await page.locator('[data-view="results"]').click();
  const path=await page.locator('.catchment-point-mark svg path').first().getAttribute('d');
  expect(path.split('L').length).toBeGreaterThan(8); // ten points, not an arc

  // And the legend says what the map does: one entry per layer, with that layer's mark, and the
  // spatial relation in the fill channel rather than in a hue of its own.
  const key=page.locator('#map-communication-header-key');
  await expect(key).toContainText('188 measles cases, one per child (188)');
  await expect(key).toContainText(/Inside \u201c[^\u201d]+\u201d \(filled\)/);
  // Every case in this example is inside, so the legend says only that. It lists the values the
  // map DREW, not every value the vocabulary allows -- a legend naming points a clip set aside,
  // on a map where nothing was clipped, tells the reader something untrue.
  await expect(key).not.toContainText('hollow');
  await expect(key).not.toContainText('Set aside by a clip');
  // And the old encoding, where hue carried the relation, is gone.
  await expect(key).not.toContainText('Outside boundary');
  await page.locator('[data-view="results"]').click();
  const marks=key.locator('.map-key-mark path');
  expect(await marks.count()).toBe(2); // one layer, one fill value

  // THE COLOUR, chosen beside the mark (2026-11-11): vermillion, and every mark and the key's mark drawn in it.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,async d=>{
    const colour=d.locator('[data-layer-colour]').first();
    await expect(colour.locator('option').first()).toContainText('Default');
    await colour.selectOption({label:'vermillion'});
  });
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  expect((await page.locator('.catchment-point-mark svg path').last().getAttribute('fill'))?.toUpperCase()).toBe('#D55E00');
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
    .nodes.find(n=>n.id==='map').params.layerSymbols?.cases?.colour)).toBe('#D55E00');
});
