import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** POINT DATA READS A CSV SEPARATED BY SEMICOLONS OR TABS (ds-3, 0.237). Tabular data 0.38.0 decides a file's separator
 *  from its header line, quote-aware, and Point data still read commas only: a ministry's semicolon file, written
 *  where the comma is the decimal mark, arrived as one column, and no longitude or latitude could be chosen. Each
 *  file is read with the separator its header line uses. */
test.use({serviceWorkers:'block'});

const files={
  semicolon:'name;Latitude;Longitude;note\nGoroumbwa;3.02;29.57;"well; protected"\nKodja hill;3.11;29.44;\nNzoro;3.30;29.72;spring\n',
  tab:'name\tLatitude\tLongitude\tnote\nGoroumbwa\t3.02\t29.57\twell, protected\nKodja hill\t3.11\t29.44\t\nNzoro\t3.30\t29.72\tspring\n'};

for(const [kind,text] of Object.entries(files))test(`a CSV separated by ${kind}s is read, its coordinate columns proposed by name`,async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#node-library [data-add="point_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#input-mode').selectOption('csv');
  await page.locator('#input-file').setInputFiles({name:`sites-${kind}.csv`,mimeType:'text/csv',buffer:Buffer.from(text)});
  await expect(page.locator('#csv-mapping')).toBeVisible({timeout:30000});
  const chosen=async id=>(await page.locator(`#${id} option:checked`).innerText()).trim();
  expect(await chosen('csv-longitude')).toBe('Longitude');
  expect(await chosen('csv-latitude')).toBe('Latitude');
  await page.locator('#csv-preview').click();
  await expect(page.locator('#input-summary')).toContainText('3 draft point records',{timeout:30000});
  await page.locator('#config-apply').click();
  await expect(page.locator('#input-dialog')).toHaveCount(0,{timeout:30000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  const points=saved.nodes.find(n=>n.type==='point_input').params.data.features;
  expect(points.map(f=>f.properties.note)).toEqual([kind==='semicolon'?'well; protected':'well, protected','','spring']);
  expect(points[0].geometry.coordinates).toEqual([29.57,3.02]);
  expect(errors).toEqual([]);
});
