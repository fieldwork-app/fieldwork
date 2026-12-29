import {test,expect} from './fixtures.mjs';
import {configureStep} from './configure-step.mjs';
import assert from 'node:assert/strict';
import {runOpened} from './run-opened.mjs';

// What a site out of reach of the streets gets, and what the practitioner is told about it.
// Before 2026-10-14 it threw and discarded every other site's catchment. Experiment 114 asked for
// two things instead: an answer that says what it assumed, and an alert that can be acted on.
test('a site past the snap limit is routed off-network, and the widget says so',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:45000});
  const widget=page.locator('.react-flow__node[data-id="catchments"]');
  await expect(widget.locator('.node')).not.toHaveClass(/alerting/);
  await expect(widget.locator('.node-alert')).toHaveCount(0);

  // 5 m from a street is closer than any of the eight pumps stands, so every one is marked.
  await widget.click();
  await configureStep(page,{'isochrone-maxSnapM':'5'});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});

  // The run completed and the catchments are still drawn: this is a finding, not a failed run.
  await expect(widget.locator('.node')).toHaveClass(/alerting/);
  await expect(widget.locator('.node-alert')).toContainText('routed off-network');
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map [data-catchment]')).not.toHaveCount(0);
  await expect(page.locator('.inspector-alert')).toContainText('Out of bounds');
  // The whole warning, in its dialog (2026-11-12).
  await page.locator('#alert-details').click();
  const alert=page.locator('#alert-dialog');
  await expect(alert.locator('thead')).toContainText('Site');
  await expect(alert).toContainText('Routed off the network');
  await expect(alert).toContainText('charged as a straight line');
  // Mode-neutral: see tests/catchments.test.mjs. 2026-10-25.
  await expect(alert).toContainText('assumes ground that can be crossed');
  assert.ok((await alert.locator('tbody tr').count())>0,'each site is named with the leg it was charged');
  await alert.locator('#config-cancel').click();

  // The badge closes. It covers the node it is about, and once it has been read it is in the
  // way -- the practitioner asked for an x on 2026-10-15. Closing it keeps the finding: the
  // Inspector still carries the whole alert, and the node still glows.
  await page.locator('[data-view="workflow"]').click();
  await widget.locator('.node-alert-close').click();
  await expect(widget.locator('.node-alert')).toHaveCount(0);
  await expect(page.locator('.inspector-alert')).toContainText('Out of bounds');
  await expect(widget.locator('.node')).toHaveClass(/alerting/);

  // And it comes back on the next run, because a finding that stays dismissed across runs makes
  // the canvas quieter and less true.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await expect(widget.locator('.node-alert')).toContainText('routed off-network');
  // Boldly, in the warning token rather than the ordinary border colour.
  //
  // This asserted the DANGER token until 2026-10-16, when a second state arrived: a step that
  // did not run at all. Both were drawn in the same red, so "your answer has a caveat" looked
  // exactly like "you have no answer" -- and this IS a caveat. The catchment ran, its counts
  // are usable, and what the alert says is that they are over the sites that reached something.
  // Red is now reserved for a step that produced nothing.
  const ring=await widget.locator('.node').evaluate(n=>getComputedStyle(n).boxShadow);
  // The colours are read from the theme, not pinned: ui-9 (0.237) gave each family one value.
  const token=name=>page.evaluate(n=>(name=>{const p=document.createElement('i');p.style.color=`var(${name})`;document.body.append(p);const c=getComputedStyle(p).color;p.remove();return c;})(n),name);
  assert.ok(ring.includes(await token('--warning')),'the glow uses --warning');
  assert.ok(!ring.includes(await token('--danger')),'and not the danger token, which now means a step that did not run');
  await page.screenshot({path:'test-results/unconnected-sites-alert.png'});
  await page.locator('[data-view="rules"]').click();
  await expect(page.locator('#n3-preview')).toContainText('fw:offNetworkSiteCount');
  await expect(page.locator('#n3-preview')).toContainText('fw:offNetworkMetres');

  // The loop closes: the omission is acted on by raising the limit, and the alert goes.
  await page.locator('[data-view="workflow"]').click();
  await widget.click();
  await configureStep(page,{'isochrone-maxSnapM':'150'});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await expect(widget.locator('.node')).not.toHaveClass(/alerting/);
  await expect(page.locator('.inspector-alert')).toHaveCount(0);
});

// When even a straight line cannot be afforded there is no answer to give, and no polygon that
// would not be a lie. The site is named instead, and the omission follows the value downstream:
// a summary over seven of nine catchments is also over seven of nine.
test('a site whose walk spends the budget gets no result, and the omission travels downstream',async({page})=>{
  await page.goto('/?example=snow-isochrone');
  await runOpened(page,{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="catchments"]').click();
  await configureStep(page,{'isochrone-maxSnapM':'1000','isochrone-times':'0.1'});
  // The shipped example draws four cumulative bands; the single travel time below is what the
  // widget uses once they are cleared. Six seconds of walking buys 7.5 m, and the pump stands
  // 10.9 m from the nearest junction.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await expect(page.locator('.inspector-alert')).toContainText('with no result');
  await page.locator('#alert-details').click();
  const alert=page.locator('#alert-dialog');
  await expect(alert).toContainText('No result');
  await expect(alert).toContainText('spends the whole travel budget');
  await alert.locator('#config-cancel').click();
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="summary"] .node')).toHaveClass(/alerting/);
  await page.locator('[data-view="rules"]').click();
  await expect(page.locator('#n3-preview')).toContainText('fw:unconnectedSiteCount');
});
