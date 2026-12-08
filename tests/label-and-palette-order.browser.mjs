import {test,expect} from './fixtures.mjs';

// ONE WORD FOR THE LABEL, A STANDARD PANEL'S SHAPE, AND THE PALETTE'S ORDER (the practitioner, 2026-12-07).
test('the palette is alphabetical within each group',async({page})=>{
  await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
  await page.locator('#node-library [data-add="point_input"]').click();
  const groups=await page.locator('#node-library').evaluate(el=>{const out=[];let cur=null;
    for(const child of el.children){if(child.classList.contains('library-group')){cur=[];out.push(cur);}
      else if(cur&&child.matches('[data-add]'))cur.push(child.querySelector('strong')?.textContent??'');}
    return out;});
  expect(groups.length).toBeGreaterThan(2);
  for(const titles of groups)expect(titles).toEqual([...titles].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})));
});

for(const type of ['chart_output','map_output','table_output','select_rows'])
  test(`${type}: its first section is Label, the field Label, and no description line opens the panel`,async({page})=>{
    await page.goto('/?example=blank');await page.locator('html[data-ready="true"]').waitFor();
    await page.locator('#node-library [data-add="point_input"]').click();
    await page.locator(`#node-library [data-add="${type}"]`).click();
    await page.locator('[data-view="workflow"]').click();
    await page.locator('.react-flow__node').last().click();
    const inspector=page.locator('#inspector-content');
    const label=inspector.locator('[data-standard-section="label"]');
    await expect(label.locator('h3')).toHaveText('Label');
    await expect(label.locator('label.field-label').first()).toHaveText('Label');
    await expect(inspector.locator(':scope > p.description, :scope > .inspector-body > p.description')).toHaveCount(0);
  });
