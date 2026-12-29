import {test,expect} from './fixtures.mjs';
import {zipSync,strToU8} from 'fflate';
import {collectPageErrors} from './page-errors.mjs';

/** AN EXCEL WORKBOOK, READ BY TABULAR DATA. The practitioner, 2026-11-08: *"Yes add Excel."* A workbook of two sheets,
 *  made here: the first is notes about the data, the second the table. The sheet is chosen, the table set up as a CSV
 *  is, and the step says which sheet it read. Cells are read as written: a number stays a number, text stays text. */
test.use({serviceWorkers:'block'});
const sheetXml=rows=>`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>`
  +rows.map((row,r)=>`<row r="${r+1}">`+row.map((v,c)=>{const ref=`${String.fromCharCode(65+c)}${r+1}`;
    return typeof v==='number'?`<c r="${ref}"><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`;}).join('')+'</row>').join('')
  +'</sheetData></worksheet>';
const workbook=()=>Buffer.from(zipSync({
  '[Content_Types].xml':strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'),
  'xl/workbook.xml':strToU8('<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
    +'<sheet name="About" sheetId="1" r:id="rId1"/><sheet name="Cases" sheetId="2" r:id="rId2"/></sheets></workbook>'),
  'xl/_rels/workbook.xml.rels':strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    +'<Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>'),
  'xl/worksheets/sheet1.xml':strToU8(sheetXml([['note'],['Made up for this test']])),
  'xl/worksheets/sheet2.xml':strToU8(sheetXml([['district','cases','deaths'],['Northgate',61,2],['Eastmarsh',12,0],['Harbour',3,'']])),
}));

test('a workbook sheet is chosen, read as a table, and named on the step',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('label[for="table-file"]')).toContainText('CSV, Excel, Stata, Parquet or PSMSL file');
  await page.locator('#table-file').setInputFiles({name:'districts.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook()});
  // TWO SHEETS, so the choice is offered; the first is read until another is chosen.
  await expect(page.locator('#table-sheet-row')).toBeVisible();
  // The first sheet, a note of one column, is read as a list (2026-11-29), and the other sheet can be chosen.
  await expect(page.locator('#table-sheet')).toHaveValue('About');
  await page.locator('#table-sheet').selectOption('Cases');
  await expect(page.locator('#table-workbook')).toContainText('Excel workbook, sheet "Cases": 3 rows of 3 columns');
  await expect(page.locator('#table-keys')).toContainText('district');
  // Read wide: one row per district, cases and deaths.
  await page.locator('#table-keys input[value="district"]').check();
  for(const c of ['cases','deaths'])await page.locator(`#table-keys input[value="${c}"]`).uncheck();
  await expect(page.locator('#table-after')).toContainText('Northgate');
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  await expect(page.locator('.inspector .standard-sentence')).toContainText('Reads districts.xlsx, sheet Cases, wide: one row per district, 2 variables');
  // Harbour's empty deaths cell is kept as unknown, never zero. Three districts, said as three records since
  // 2026-11-23: the six rows are what the melt makes of them, and a reader of a line list counts the districts.
  await expect(page.locator('.inspector [data-standard-section="result"]')).toContainText('3 records, 1 values absent');
  const source=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='table_input').params.source);
  expect(source.sheet).toBe('Cases');
  expect(errors).toEqual([]);
});

/** A WORKBOOK AS MICROSOFT PLANNER EXPORTS IT (2026-12-08): `x:`-prefixed tags, cells with no address, the plan's details
 *  above an empty row and the header on row 9, dates as numbers in a date format. The dialog says where the header is
 *  and what is above it, and a date is read as ISO with its time of day. */
const planner=()=>{
  const NS='xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const c=(v,s=0)=>typeof v==='number'?`<x:c s="${s}" t="n"><x:v>${v}</x:v></x:c>`:`<x:c s="${s}" t="str"><x:v>${v}</x:v></x:c>`;
  const row=(r,cells)=>`<x:row r="${r}">${cells.join('')}</x:row>`;
  const sheet=[row(1,[c('Project name'),c('A plan')]),row(2,[c('Exported on'),c(46106.5884,1)]),row(8,[c('')]),
    row(9,[c('Task number'),c('Name'),c('Start'),c('Effort')]),row(10,[c(1),c('Help desk'),c(45889.625,1),c('1 hour')]),
    row(11,[c(2),c('Mission'),c(45890,1),c('24 hours')])].join('');
  return Buffer.from(zipSync({
    'xl/workbook.xml':strToU8(`<?xml version="1.0"?><x:workbook ${NS}><x:sheets><x:sheet name="Project tasks" sheetId="1" r:id="R1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" /></x:sheets></x:workbook>`),
    'xl/_rels/workbook.xml.rels':strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="R1" Target="/xl/worksheets/sheet1.xml" /></Relationships>'),
    'xl/styles.xml':strToU8(`<?xml version="1.0"?><x:styleSheet ${NS}><x:numFmts><x:numFmt numFmtId="165" formatCode="[$-en]M/d/yyyy;@" /></x:numFmts><x:cellXfs><x:xf numFmtId="0" /><x:xf numFmtId="165" /></x:cellXfs></x:styleSheet>`),
    'xl/worksheets/sheet1.xml':strToU8(`<?xml version="1.0"?><x:worksheet ${NS}><x:sheetData>${sheet}</x:sheetData></x:worksheet>`)}));
};

test('a Planner export: the header on row 9 is found, the rows above it named, and its dates read with their time of day',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'planner.xlsx',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:planner()});
  await expect(page.locator('#table-workbook')).toContainText('Excel workbook, sheet "Project tasks": 2 rows of 4 columns, the header on row 9, under 2 rows not read as data: Project name, Exported on.');
  await expect(page.locator('#table-keys')).toContainText('Task number');
  await expect(page.locator('#table-after')).toContainText('2025-08-20T15:00');
  await expect(page.locator('#table-after')).toContainText('2025-08-21');
  expect(errors).toEqual([]);
});
