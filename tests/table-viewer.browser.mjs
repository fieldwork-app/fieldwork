import {test,expect} from './fixtures.mjs';
import {openFixture} from './open-fixture.mjs';
import {collectPageErrors} from './page-errors.mjs';

// "For tabular data, I should have a quick look button to browse the table as a modal. The
// Inspector panel is too narrow to display potentially wider tables." -- the practitioner,
// 2026-10-16. What a tabular input offered in that 292px panel was a filename, a row count and a
// <details> block of JSON describing the table's SHAPE: everything about the table except the
// table.
test('a tabular input opens its rows in a dialog, and changes nothing',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await openFixture(page,'rulesets-workflow.json');
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  const saved=()=>page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'));
  const before=await saved();

  // The SIMULATED copy, so the gaps are visible in the rows themselves.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="gapped"]').click();
  await page.locator('#quick-look').click();
  const dialog=page.locator('#table-viewer');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('SIMULATED: three dates with no count recorded');

  // The table's own columns: what it is keyed by, then the one thing it measures. Each header
  // also carries that column's profile (experiment 117), so these match on the column name.
  await expect(dialog.locator('th')).toHaveText([/^#$/,/^date/,/^deaths/]);
  await expect(dialog.locator('tbody tr')).toHaveCount(43);
  await expect(dialog.locator('.records-rows')).toHaveText('43 of 43 rows');
  // A value nobody recorded reads as missing, not as a tidy blank: the difference is what a
  // rule over this column turns on.
  await expect(dialog.locator('.record-missing')).toHaveCount(3);
  // And the unit, stated rather than inferred.
  await expect(dialog).toContainText('One value column, deaths, in deaths');

  // Filtering narrows the rows and says how many of how many.
  await page.locator('#table-viewer-filter').fill('1854-09-0');
  await expect(dialog.locator('.records-rows')).toHaveText('9 of 43 rows');

  // It is a reader. Closing it leaves the workflow byte for byte as it was.
  await dialog.locator('#table-viewer-close').click();
  await expect(dialog).toBeHidden();
  expect(await saved()).toBe(before);
  expect(errors).toEqual([]);
});

// Point records are read in the same panel for the same reason.
test('a point input opens its records in the same dialog',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await openFixture(page,'rulesets-workflow.json');
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});

  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="buildings"]').click();
  await page.locator('[data-records-quicklook]').click();
  const dialog=page.locator('#table-viewer');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('th')).toHaveText([/^#$/,/^name/,/^DEATHS/,/^FID/]);
  await expect(dialog).toContainText('250 records, 3 columns');
  await dialog.locator('#table-viewer-close').click();
  await expect(dialog).toBeHidden();
  expect(errors).toEqual([]);
});

/** EVERY ROW CAN BE REACHED (2026-12-09). The practitioner, loading a Planner export of 2,670 tasks: *"When I load it in
 *  the current project it only shows up to July 2026."* Quick Look drew the first 2,000 rows and offered no way to the
 *  rest, so a file running to December read as one ending on row 2,000's date. The rows come in pages, and the last page
 *  holds the last row. */
test('a table longer than one page can be paged to its last row',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  const csv='task,start\n'+Array.from({length:2500},(_,i)=>`t${i+1},2026-01-01`).join('\n')+'\n';
  await page.locator('#table-file').setInputFiles({name:'tasks.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  await page.locator('#quick-look').click();
  const dialog=page.locator('#table-viewer');
  await expect(dialog.locator('.records-rows')).toContainText('2500 of 2500 rows');
  await expect(dialog.locator('.records-rows')).toContainText('rows 1 to 2,000');
  await expect(dialog.locator('tbody tr')).toHaveCount(2000);
  await dialog.locator('[data-rows-page="next"]').click();
  await expect(dialog.locator('.records-rows')).toContainText('rows 2,001 to 2,500');
  await expect(dialog.locator('tbody tr')).toHaveCount(500);
  // The last row is the file's last row, numbered as it stands in the table, not as it stands on the page.
  await expect(dialog.locator('tbody tr').last()).toContainText('2500');
  await expect(dialog.locator('tbody tr').last()).toContainText('t2500');
  await expect(dialog.locator('[data-rows-page="next"]')).toBeDisabled();
  await dialog.locator('[data-rows-page="previous"]').click();
  await expect(dialog.locator('tbody tr').first()).toContainText('t1');
  // A filter starts again from its first page.
  await dialog.locator('[data-rows-page="next"]').click();
  await page.locator('#table-viewer-filter').fill('t25');
  await expect(dialog.locator('.records-rows')).toContainText('12 of 2500 rows');
  await expect(dialog.locator('tbody tr').first()).toContainText('t25');
  expect(errors).toEqual([]);
});
