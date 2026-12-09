import test from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {readXlsx} from '../build/xlsx.js';

/** A WORKBOOK AS MICROSOFT PLANNER EXPORTS IT (2026-12-08). The practitioner's "HI Team Planner.xlsx" read as nothing:
 *  every tag carries an `x:` prefix, its cells carry no address, its header is on row 9 under a block of project
 *  details and an empty row, and its dates are numbers in a date format. Decided 2026-12-07: a date cell is read as
 *  ISO and keeps its time of day, even where the format shows the date only. Built here by hand, with no names from
 *  the practitioner's file. */
const NS='xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const R='xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const cell=(v,s=1)=>typeof v==='number'?`<x:c s="${s}" t="n"><x:v>${v}</x:v></x:c>`:`<x:c s="${s}" t="str"><x:v>${v}</x:v></x:c>`;
const row=(r,cells)=>`<x:row r="${r}">${cells.join('')}</x:row>`;
function workbook(rows,{date1904=false,prefixed=true}={}){
  const styles=`<?xml version="1.0"?><x:styleSheet ${NS}><x:numFmts count="1"><x:numFmt numFmtId="165" formatCode="[$-en]M/d/yyyy;@" /></x:numFmts>`
    +`<x:cellXfs><x:xf numFmtId="0"/><x:xf numFmtId="0"/><x:xf numFmtId="14"/><x:xf numFmtId="9"/><x:xf numFmtId="49"/><x:xf numFmtId="165"/><x:xf numFmtId="2"/><x:xf numFmtId="20"/><x:xf numFmtId="46"/><x:xf numFmtId="22"/></x:cellXfs></x:styleSheet>`;
  let files={
    'xl/workbook.xml':`<?xml version="1.0"?><x:workbook ${NS}>${date1904?'<x:workbookPr date1904="1"/>':''}<x:sheets><x:sheet name="Project tasks" sheetId="1" r:id="R1" ${R} /></x:sheets></x:workbook>`,
    'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships><Relationship Id="R1" Target="/xl/worksheets/sheet1.xml" /></Relationships>',
    'xl/styles.xml':styles,
    'xl/worksheets/sheet1.xml':`<?xml version="1.0"?><x:worksheet ${NS}><x:sheetData>${rows.join('')}</x:sheetData></x:worksheet>`};
  if(!prefixed)files=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v.replace(/<(\/?)x:/g,'<$1').replace(/xmlns:x=/g,'xmlns=')]));
  return zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])));
}
const PLANNER=[
  row(1,[cell('Project name'),cell('A plan')]),
  row(3,[cell('Project start date'),cell(45889.375,5)]),
  row(6,[cell('% complete'),cell(0.97,3)]),
  row(8,[cell('')]),
  row(9,[cell('Task number'),cell('Name'),cell('Start'),cell('Finish'),cell('Effort'),cell('Ratio')]),
  row(10,[cell(1),cell('Help desk'),cell(45889.625,5),cell(45889,5),cell(''),cell(0.5,6)]),
  row(11,[cell(2),cell('Mission, goals'),cell(45890.375,5),cell(45890.7083333333,5),cell('24 hours'),cell(2,6)])];

test('Planner: prefixed tags and cells without addresses are read, in the order they are written',()=>{
  const [sheet]=readXlsx(workbook(PLANNER));
  assert.equal(sheet.name,'Project tasks');
  assert.deepEqual(sheet.headers,['Task number','Name','Start','Finish','Effort','Ratio']);
  assert.equal(sheet.rows.length,2);
  assert.equal(sheet.rows[1][1],'Mission, goals');
  assert.equal(sheet.rows[1][4],'24 hours');
});

test('Planner: the header is the first row after the empty row that ends the block above it, and that block is kept',()=>{
  const [sheet]=readXlsx(workbook(PLANNER));
  assert.equal(sheet.headerRow,9);
  assert.deepEqual(sheet.above,[['Project name','A plan'],['Project start date','2025-08-20T09:00'],['% complete','0.97']]);
});

test('A sheet with no empty row above its widest row keeps its header on row 1, even with a blank header cell',()=>{
  const [sheet]=readXlsx(workbook([row(1,[cell('id'),cell('')]),row(2,[cell('a'),cell('b')])]));
  assert.deepEqual(sheet.headers,['id','']);
  assert.equal(sheet.headerRow,1);
  assert.deepEqual(sheet.above,[]);
});

test('A table with an empty row inside it keeps its header on the first row',()=>{
  const [sheet]=readXlsx(workbook([row(1,[cell('id'),cell('name'),cell('')]),row(2,[cell('1'),cell('a'),cell('')]),row(3,[cell('')]),
    row(4,[cell('2'),cell('b'),cell('a note')])]));
  assert.deepEqual(sheet.headers,['id','name','']);
  assert.equal(sheet.headerRow,1);
  assert.equal(sheet.rows.length,2);
});

test('A number in a date format is read as ISO and keeps its time of day; other numbers are read as written',()=>{
  const [sheet]=readXlsx(workbook(PLANNER));
  assert.deepEqual(sheet.rows[0].slice(2,4),['2025-08-20T15:00','2025-08-20']);
  assert.deepEqual(sheet.rows[1].slice(2,4),['2025-08-21T09:00','2025-08-21T17:00']);
  assert.equal(sheet.rows[0][0],'1');
  assert.equal(sheet.rows[0][5],'0.5','a number format with no date in it leaves the number as written');
});

test('Built-in date formats, seconds, the 1904 date system and unprefixed workbooks',()=>{
  const rows=[row(1,[cell('when')]),row(2,[cell(45889,2)]),row(3,[cell(45889.50001157,2)]),row(4,[cell(60.5,2)]),row(5,[cell(59,2)])];
  const [plain]=readXlsx(workbook(rows,{prefixed:false}));
  assert.deepEqual(plain.rows.map(r=>r[0]),['2025-08-20','2025-08-20T12:00:01','60.5','1900-02-28'],
    'serial 60 is the 29 February 1900 Excel counts and the calendar does not, so it is read as written');
  const [mac]=readXlsx(workbook([row(1,[cell('when')]),row(2,[cell(44427,2)])],{date1904:true}));
  assert.deepEqual(mac.rows[0],['2025-08-20']);
});

/** FOUND BY GEMINI'S REVIEW OF PR #38 (2026-12-08). Excel often writes an empty, formatted cell far below a table; the
 *  reader made an array to that row and spread it into Math.max, which overflowed the stack. */
test('a formatted empty cell on row 200,000 does not overflow the reader, and adds no row',()=>{
  const [sheet]=readXlsx(workbook([row(1,[cell('Name'),cell('Count')]),row(2,[cell('A'),cell(3)]),'<x:row r="200000"><x:c s="0"/></x:row>']));
  assert.deepEqual(sheet.headers,['Name','Count']);
  assert.deepEqual(sheet.rows,[['A','3']]);
});

test('a formatted empty cell far to the right adds no columns, on its own row or on a row that holds something',()=>{
  const [sheet]=readXlsx(workbook([row(1,[cell('Name'),cell('Count')]),
    '<x:row r="2"><x:c r="A2" s="1" t="str"><x:v>A</x:v></x:c><x:c r="B2" s="1" t="n"><x:v>3</x:v></x:c><x:c r="ZZ2" s="0"/></x:row>',
    '<x:row r="200000"><x:c r="ZZ200000" s="0"/></x:row>']));
  assert.deepEqual(sheet.headers,['Name','Count']);
  assert.deepEqual(sheet.rows,[['A','3']]);
});

test('seventy thousand rows are read, past the arguments a spread can pass',()=>{
  const rows=[row(1,[cell('Name'),cell('Count')])];
  for(let r=2;r<=70_001;r++)rows.push(row(r,[cell(`P${r}`),cell(r)]));
  const [sheet]=readXlsx(workbook(rows));
  assert.equal(sheet.rows.length,70_000);
  assert.deepEqual(sheet.rows.at(-1),['P70001','70001']);
});

test('a time of day or a duration is read as a time, not as a date in 1899',()=>{
  const [sheet]=readXlsx(workbook([row(1,[cell('Clock'),cell('Took'),cell('When')]),
    row(2,[cell(0.1875,7),cell(1.1041666666666667,8),cell(45889.625,9)])]));
  // h:mm on 0.1875 is 4:30; [h]:mm:ss on 1.104… is 26:30:00, a duration over a day; a date and time stays ISO.
  assert.deepEqual(sheet.rows[0],['04:30','26:30','2025-08-20T15:00']);
});
