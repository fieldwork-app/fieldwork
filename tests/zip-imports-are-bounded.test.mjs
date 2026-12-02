import test from 'node:test';
import assert from 'node:assert/strict';
import {zipSync,strToU8} from 'fflate';
import {readXlsx} from '../build/xlsx.js';
import {readKmz} from '../build/gps-import.js';
import {readLinesKmz} from '../build/line-layer.js';
import {archiveEntry} from '../build/remote-table.js';

/** A ZIP'S EXPANSION IS BOUNDED (the independent review of 2026-12-02, parser-2), and an Excel cell address cannot set a
 *  table's width past Excel's last column (P7). A 196 KB "workbook" had held 2 GB; `ZZZZZ1` had made 12 million
 *  columns. The zip's central directory says how large each file is, and fflate allocates that much, so an archive
 *  claiming more than may be read back in is refused before anything is expanded. */
const declaring=(files,bytes)=>{
  const z=zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])));
  const v=new DataView(z.buffer);
  for(let i=0;i<z.length-4;i++)if(v.getUint32(i,true)===0x02014b50)v.setUint32(i+24,bytes,true);
  return z;
};
const big=600_000_000;
test('a workbook, a KMZ and a fetched archive claiming 600 MB are refused before they are expanded',()=>{
  const said=/expands to more than the 500 MB/;
  assert.throws(()=>readXlsx(declaring({'xl/workbook.xml':'<workbook/>'},big)),said);
  assert.throws(()=>readKmz(declaring({'doc.kml':'<kml/>'},big)),said);
  assert.throws(()=>readLinesKmz(declaring({'doc.kml':'<kml/>'},big)),said);
  assert.throws(()=>archiveEntry(declaring({'data.csv':'a,b\n1,2\n'},big),'data.csv'),said);
});

test('a cell past column XFD, the last Excel has, is refused rather than widening the table',()=>{
  const book=zipSync({
    'xl/workbook.xml':strToU8('<workbook><sheets><sheet name="One" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels':strToU8('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/worksheets/sheet1.xml':strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>a</t></is></c><c r="ZZZZZ1"><v>1</v></c></row></sheetData></worksheet>')});
  assert.throws(()=>readXlsx(book),/ZZZZZ1.*past XFD/);
  const fine=zipSync({...Object.fromEntries(Object.entries({
    'xl/workbook.xml':'<workbook><sheets><sheet name="One" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>a</t></is></c><c r="XFD1"><v>1</v></c></row></sheetData></worksheet>'}).map(([k,v])=>[k,strToU8(v)]))});
  assert.equal(readXlsx(fine)[0].headers.length,16384);
});
