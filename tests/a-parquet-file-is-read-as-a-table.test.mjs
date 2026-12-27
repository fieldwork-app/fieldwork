import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readParquet} from '../build/parquet-table.js';
import {parseCSV,csvDelimiter} from '../build/input-data.js';

/** A PARQUET FILE IS READ AS A TABLE (ds-3, 0.237): with the reader that already reads Overture's GeoParquet, each cell
 *  as the file holds it, written as text the way a CSV of it would say it. Made-up rows, written by
 *  tests/fixtures/make-parquet-table.py with pyarrow: one column of each kind a line list carries, across row groups,
 *  snappy and zstd. */
const read=name=>readParquet(new Uint8Array(readFileSync(new URL(`./fixtures/parquet-table-${name}.parquet`,import.meta.url))),1000);
const HEADERS=['id','name','onset','seen','dose','positive','contacts','weight','big','tags'];
const ROWS=[
  ['1','Ana','2024-01-03','2024-01-05T14:30Z','12.34','true','3','61.5','9007199254740993','["fever","rash"]'],
  ['2','Bénédicte','2024-02-29','2024-03-01T00:00Z','0.10','false','','72','-1','[]'],
  ['3','','','','','','0','','',''],
  ['4','Kwame','2023-12-31','2024-01-01T08:15:30.250Z','-3.50','true','12','0.1','0','["cough"]'],
  ['5','Ngozi','2024-03-01','2024-03-02T23:59Z','100.00','false','7','1e-7','2','["fever"]']];

test('each cell as the file holds it: a date as a date, a UTC time with its zone, a decimal at its scale, a 64-bit integer exactly',async()=>{
  for(const name of ['snappy','zstd']){
    const t=await read(name);
    assert.deepEqual(t.headers,HEADERS,name);
    assert.deepEqual(t.rows,ROWS,name);
  }
  assert.equal((await read('snappy')).rowGroups,3);
});

test('what was written differently from the file is said, by column',async()=>{
  const {notes}=await read('snappy');
  assert.ok(notes.some(n=>/tags/.test(n)&&/JSON/.test(n)),notes.join(' | '));
  assert.ok(notes.some(n=>/seen/.test(n)&&/UTC/.test(n)),notes.join(' | '));
});

test('a file with more rows than a table holds is refused before it is read, by its count',async()=>{
  await assert.rejects(readParquet(new Uint8Array(readFileSync(new URL('./fixtures/parquet-table-zstd.parquet',import.meta.url))),4),/5 rows; at most 4/);
});

test('a CSV file separated by semicolons or tabs is read in columns, the header line deciding, quotes respected',()=>{
  assert.equal(csvDelimiter('district;cases\nNord;3\n'),';');
  assert.equal(csvDelimiter('district\tcases\n'),'\t');
  assert.equal(csvDelimiter('"a;b;c",d\n'),',');
  assert.equal(csvDelimiter('district,cases\n'),',');
  const t=parseCSV('district;cases;note\nNord;3;"a;b"\nSud;4;\n',100,1e6,';');
  assert.deepEqual(t.headers,['district','cases','note']);
  assert.deepEqual(t.rows,[['Nord','3','a;b'],['Sud','4','']]);
});
