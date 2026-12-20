import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

// HAGELLOCH'S SECOND WORKFLOW, AS SHIPPED (experiment 200): opened from the project, it runs as it stands and shows the
// serial intervals, the secondary cases and the transmission tree.
test('Hagelloch: who infected whom opens, runs, and shows the intervals, the secondary cases and the tree',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=hagelloch-chains');
  // Filed under its project, beside the curve and the map, not under the first example.
  await expect(page.locator('#project-select option:checked')).toHaveText('Measles in Hagelloch, 1861 · 5 workflows');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90_000});
  await page.locator('[data-view="results"]').click();
  const tabs=page.locator('#result-tabs [data-output]');
  // Five with the network (experiment 241), since 0.222 a sixth: Transmission chains' table; and since 0.235 a seventh,
  // the spread of secondary cases.
  await expect(tabs).toHaveCount(7);
  await page.getByRole('tab',{name:'▥ Who infected whom',exact:true}).click();
  // Drawn by Vega-Lite (the practitioner, 2026-11-09): a symbol per case, and two rules per link, down then across.
  await expect(page.locator('#vega-chart g.mark-symbol.role-mark path')).toHaveCount(188,{timeout:30_000});
  await expect(page.locator('#vega-chart g.mark-rule.role-mark line')).toHaveCount(368);
  await expect(page.locator('#vega-chart svg.marks')).toContainText('No infector recorded');
  await expect(page.locator('main').first()).toContainText('188 cases in 4 chains');
  await page.getByRole('tab',{name:'Secondary cases per child'}).click();
  await expect(page.locator('main').first()).toContainText('secondary_cases');
  await page.getByRole('tab',{name:'Serial intervals'}).click();
  await expect(page.locator('main').first()).toContainText('serial_interval_days');
  // EACH CHILD'S CHAIN, by the step built for chains (0.222): the columns it adds beside the child's own.
  await page.getByRole('tab',{name:'Each child’s chain and generation'}).click();
  for(const column of ['chain','generation','offspring','chain_size'])
    await expect(page.getByRole('columnheader',{name:column,exact:true}).first()).toBeVisible();
  // And on the map (step 4): a line from each infector's house to the case's, where they are two houses.
  await page.getByRole('tab',{name:'Who infected whom, on the map'}).click();
  await expect(page.locator('#map line.map-link')).toHaveCount(94);
  await expect(page.locator('#result-metrics')).toContainText('94 lines drawn');
  await expect(page.locator('#result-metrics')).toContainText('90 links at one place, not drawn');
  await expect(page.locator('#result-metrics')).toContainText('4 name nothing in infector');
  await expect(page.locator('#map-communication-key')).toContainText('Line into generation 3 (46)');
  // HOW UNEVENLY THE CHILDREN INFECTED OTHERS (0.235): each child's offspring alone, Poisson then negative binomial,
  // the numbers statsmodels 0.15.0 gives on the same 188 children (tests/regression-negative-binomial.test.mjs).
  // Serial interval's note on the 4 children with no infector stays up over the canvas's lower right: close it, as a
  // reader would, before opening the step drawn there.
  await page.locator('#toast').getByRole('button',{name:'Close this message'}).click();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="offspring-poisson"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Poisson regression of offspring, with no exposure: mean count 0.979');
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Pearson dispersion 7.0');
  await page.locator('.react-flow__node[data-id="offspring-nb"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Negative binomial regression of offspring, with no exposure: mean count 0.979');
  await expect(page.locator('#inspector-content .standard-result')).toContainText('so k = 1 / alpha = 0.255');
  await page.locator('[data-view="results"]').click();
  // Its tab shows the spread its label promises: alpha and k are rows of the table (Regression 0.17.1).
  await page.getByRole('tab',{name:'Mean secondary cases and their spread'}).click();
  for(const statistic of ['alpha upper 95%','k lower 95%'])
    await expect(page.getByRole('rowheader',{name:statistic,exact:true}).first()).toBeVisible();
  await page.screenshot({path:'test-results/hagelloch-chains-example.png',fullPage:true});
  expect(errors).toEqual([]);
});
