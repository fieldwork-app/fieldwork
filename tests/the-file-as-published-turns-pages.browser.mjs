import {test,expect} from './fixtures.mjs';

/** THE FILE AS PUBLISHED, A PAGE AT A TIME, in the dialog (the practitioner, 2026-12-25: 40 rows by 40 columns). A wide
 *  file of 90 rows and 100 measures: Before holds one page and turns both ways, and the subject stays on every page. */
const headers=['subject',...Array.from({length:100},(_,i)=>`m${i+1}`)];
const csv=headers.join(',')+'\n'+Array.from({length:90},(_,r)=>[`s${r+1}`,...headers.slice(1).map((_,c)=>String(r*1000+c))].join(',')).join('\n')+'\n';

test('Tabular data\'s Before turns pages of rows and of columns, the key on every page',async({page})=>{
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'wide-100.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  const before=page.locator('#table-before');
  await expect(before.locator('tbody tr')).toHaveCount(40);
  const keys=await before.locator('thead th.role-key').count();
  expect(keys).toBeGreaterThan(0);
  await expect(before.locator('thead th')).toHaveCount(keys+40);
  await expect(before.getByText(/^Rows 1 to 40 of 90$/)).toBeVisible();
  await expect(before.locator('tbody tr').first().locator('td').first()).toHaveText('s1');

  await before.getByRole('button',{name:'Next columns'}).click();
  await expect(before.getByText(/^Columns 41 to 80 of /)).toBeVisible();
  await expect(before.locator('thead th').first()).toContainText('subject');
  await before.getByRole('button',{name:'Next rows'}).click();
  await before.getByRole('button',{name:'Next rows'}).click();
  await expect(before.getByText(/^Rows 81 to 90 of 90$/)).toBeVisible();
  await expect(before.locator('tbody tr')).toHaveCount(10);
  await expect(before.locator('tbody tr').first().locator('td').first()).toHaveText('s81');
  // Turning the rows keeps the page of columns.
  await expect(before.getByText(/^Columns 41 to 80 of /)).toBeVisible();
});
