import {test,expect} from './fixtures.mjs';
import {inMapSettings} from './map-settings.mjs';
import {runOpened} from './run-opened.mjs';

test('a downloaded network can be seen in the Inspector and sent to the Map',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});

  // The Inspector shows the graph it holds, with its measurement.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="network"]').click();
  await expect(page.locator('.network-preview')).toBeVisible();
  await expect(page.locator('.inspector')).toContainText('junctions');
  await expect(page.locator('.inspector')).toContainText('directed segments');
  await expect(page.locator('.inspector')).toContainText('of street');
  // A street network has more than one segment drawn, and they are drawn in one path.
  const d=await page.locator('.network-preview path').first().getAttribute('d');
  expect(d.length).toBeGreaterThan(200);

  // And the Map can now take it, which it could not before.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  // No mode to switch. A map declares every layer port it can draw from 2026-10-15, so the
  // network is wired straight to the network port -- where this test used to have to change the
  // map's mode first, and a practitioner reaching for a street map had to pass through point
  // layers to find the option.
  await expect(page.locator('#catchment-output-mode')).toHaveCount(0);
  await expect(page.locator('#output-input-mode')).toHaveCount(0);
  await page.locator('#map-add-layer').selectOption('network');
  await expect(page.locator('#map-network')).toHaveValue('network');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map-panel')).toBeVisible();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map path')).toHaveCount(1);
  await expect(page.locator('#map-note')).toContainText('junctions');

  // A study area connected BESIDE the network is drawn with it. The practitioner, 2026-10-20:
  // "When I add both the study area and street network to the Map, the study area polygon does
  // not show up." A map is single-MODE, and the mode that won dropped every other layer from the
  // value before a renderer saw it.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  // Whatever the layer picker offers for the study area -- the option is the source node, so the
  // test asks the control rather than assuming a value.
  const areaOption=await page.locator('#map-add-layer option').evaluateAll(options=>
    (options.find(o=>/ \u00b7 area$/.test((o.textContent||'').trim()))||{}).value);
  await page.locator('#map-add-layer').selectOption(areaOption);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  // Two paths now: the streets, and the area behind them, in one frame.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map path')).toHaveCount(2);

  // And the map's own settings apply to it. The practitioner, 2026-10-20: "Map widget settings
  // (e.g., interactive and basemap) not being implemented ... That looks like a regression." The
  // static branch returned before the interactive one was reached, so a Map showing a network
  // could be set to Interactive and stayed an SVG, with the basemap control unreachable.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#catchment-map-host')).toBeVisible();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet')).toBeVisible();
  // The streets are canvas-rendered in strokes of 500 segments, not a layer per segment: a town-sized
  // graph is tens of thousands of them. Asserted as "nothing is in the SVG pane" rather than by
  // counting canvases, because the boundary is canvas-rendered too since 2026-10-20.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet canvas').first()).toBeVisible();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet .leaflet-overlay-pane path')).toHaveCount(0);
  await expect(page.locator('#map-note')).toContainText('junctions');
  // The basemap control is reachable, which is the half of the report that was unreachable.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-map-toolbar [data-basemap]')).toBeVisible();
  // Static is still static.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('plot'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#catchment-map-host')).toHaveCount(0);
  // Two again: the area is still connected, and static draws both.
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map path')).toHaveCount(2);
});

// "Stale UI artifacts --- Observations (red circles) and Sites (blue squares)." A map of a study
// area and its streets listed two layers that held nothing. A layer control that offers a layer
// which cannot appear claims the workflow has data it does not have.
test('the layer control lists only layers that hold something',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#map-add-layer').selectOption('network');
  await inMapSettings(page,d=>d.locator('#polygon-presentation').selectOption('interactive'));
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs [data-output="map"]').click();
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('.catchment-leaflet')).toBeVisible();

  await page.locator('[data-view="results"]').click();
  const layers=await page.locator('.leaflet-control-layers-overlays label').allInnerTexts();
  expect(layers.join(' | ')).toContain('Street network');
  expect(layers.join(' | ')).not.toContain('Observations');
  expect(layers.join(' | ')).not.toContain('Sites / context');
});
