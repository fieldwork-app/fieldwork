import test from 'node:test';
import assert from 'node:assert/strict';
import {findingsSummary,dataTable,keyDomains,tableReceipt,MAX_TABLE_ROWS,declaredWide,recordsOf,recordsSaid,wideDataTable} from '../build/data-table.js';

const csv=(headers,rows)=>({headers,rows});
const projection=csv(['site_id','scenario','year','quantile','value_m'],[
  ['145','ssp126','2050','0.5','0.21'],
  ['145','ssp126','2100','0.5','0.52'],
  ['145','ssp585','2050','0.5','0.24'],
  ['145','ssp585','2100','0.5','0.77'],
]);
const selection={keys:['site_id','scenario','year','quantile'],valueField:'value_m'};

test('a long-format table keeps its key and its value', () => {
  const table=dataTable(projection,selection);
  assert.equal(table.kind,'data-table');
  assert.deepEqual(table.keys,selection.keys);
  assert.equal(table.valueField,'value_m');
  assert.equal(table.rowCount,4);
  assert.equal(table.missingValueCount,0);
  assert.deepEqual(table.rows[3].key,{site_id:'145',scenario:'ssp585',year:'2100',quantile:'0.5'});
  assert.equal(table.rows[3].value,0.77);
  assert.deepEqual(keyDomains(table).scenario,['ssp126','ssp585']);
});

test('a repeated key loads and is a finding naming the rows, because a refused file cannot be diagnosed', () => {
  const duplicated=csv(projection.headers,[...projection.rows,['145','ssp126','2050','0.5','0.99']]);
  const table=dataTable(duplicated,selection);
  assert.equal(table.rowCount,duplicated.rows.length);
  assert.equal(table.findings.length,1);
  assert.equal(table.findings[0].kind,'repeated-key');
  assert.match(table.findings[0].text,/repeat site_id=145, scenario=ssp126/);
});

test('uniqueness is checked on the declared primary key, and a secondary key may repeat', () => {
  const list=csv(['ID','Household','Food','Age'],[['1','A','Y','30'],['2','A','Y','31'],['2','B','N','32']]);
  const none=dataTable(list,{keys:['ID','Household','Food'],valueField:'Age'});
  assert.equal(none.findings,undefined);
  const table=dataTable(list,{keys:['ID','Household','Food'],valueField:'Age',primaryKey:['ID'],secondaryKeys:['Household']});
  assert.deepEqual(table.primaryKey,['ID']);
  assert.deepEqual(table.secondaryKeys,['Household']);
  assert.deepEqual(table.findings.map(f=>f.rows),[[2,3]]);
  assert.equal(findingsSummary(table),'1 repeated key value');
});

test('dropping a key column keeps every row and says the key repeats', () => {
  // Without the year, the remaining key repeats: the signature of a wide table or a missing key.
  const table=dataTable(projection,{keys:['site_id','scenario','quantile'],valueField:'value_m'});
  assert.equal(table.rowCount,projection.rows.length);
  assert.ok(table.findings.every(f=>f.kind==='repeated-key'));
});

test('an absent value is kept as unknown and counted, never read as zero', () => {
  const gappy=csv(projection.headers,[...projection.rows.slice(0,3),['145','ssp585','2100','0.5','']]);
  const table=dataTable(gappy,selection);
  assert.equal(table.rows[3].value,null);
  assert.equal(table.missingValueCount,1);
  assert.equal(table.rowCount,4);
});

test('a unit is recorded as stated and is never inferred', () => {
  assert.equal(dataTable(projection,selection).unit,undefined);
  assert.equal(dataTable(projection,{...selection,unit:'metre'}).unit,'metre');
  const facts=tableReceipt({id:'t',params:{label:'T'}},dataTable(projection,selection),'run').receipt.facts;
  assert.match(facts,/fw:valueUnitStatus "unstated"/);
  assert.doesNotMatch(facts,/fw:valueUnit "/);
  const stated=tableReceipt({id:'t',params:{label:'T'}},dataTable(projection,{...selection,unit:'metre'}),'run').receipt.facts;
  assert.match(stated,/fw:valueUnitStatus "stated"/);
  assert.match(stated,/fw:valueUnit "metre"/);
});

test('the receipt records the declared contract and the counts', () => {
  const facts=tableReceipt({id:'tbl',params:{label:'T'}},dataTable(projection,selection),'r1').receipt.facts;
  assert.match(facts,/a fw:TabularInput, prov:Activity/);
  assert.match(facts,/a fw:DataTable, dcat:Dataset, prov:Entity/);
  for(const key of selection.keys)assert.match(facts,new RegExp(`fw:keyField "${key}"`));
  assert.match(facts,/fw:tableRowCount "4"\^\^xsd:integer/);
  assert.match(facts,/fw:tableMissingValueCount "0"\^\^xsd:integer/);
});

test('an absent or contradictory column selection is refused', () => {
  assert.throws(()=>dataTable(projection,{keys:[],valueField:'value_m'}),/at least one key column/);
  assert.throws(()=>dataTable(projection,{keys:['site_id','site_id'],valueField:'value_m'}),/must be distinct/);
  assert.throws(()=>dataTable(projection,{keys:['site_id'],valueField:''}),/column holding the value/);
  assert.throws(()=>dataTable(projection,{keys:['site_id'],valueField:'site_id'}),/cannot also be a key/);
  assert.throws(()=>dataTable(projection,{keys:['nope'],valueField:'value_m'}),/no column named "nope"/);
  assert.throws(()=>dataTable(projection,{keys:['site_id','scenario','year','quantile'],valueField:'absent'}),/no column named "absent"/);
});

test('a nonnumeric value and an empty key are findings; an oversized or empty table is refused', () => {
  const unreadable=dataTable(csv(projection.headers,[['145','ssp126','2050','0.5','high']]),selection);
  assert.equal(unreadable.rows[0].value,null);
  assert.equal(unreadable.findings[0].value,'high');
  assert.match(unreadable.findings[0].text,/nonnumeric value "high"/);
  const blank=dataTable(csv(projection.headers,[['','ssp126','2050','0.5','0.2']]),selection);
  assert.match(blank.findings[0].text,/no value in key column "site_id"/);
  const many=csv(['k','v'],Array.from({length:MAX_TABLE_ROWS+1},(_,i)=>[String(i),'1']));
  assert.throws(()=>dataTable(many,{keys:['k'],valueField:'v'}),/at most 250,000 rows/);
  assert.throws(()=>dataTable(csv(['k','v'],[]),{keys:['k'],valueField:'v'}),/no rows/);
});

test('a key value with spaces around it is read without them, and that is said, not silent',async()=>{
  // The practitioner, 2026-11-12, of MERS's "Family member " (Validation Lab check 49): "Trim, and say so".
  const {dataTable:read,findingsSummary:summary}=await import('../build/data-table.js');
  const {tableIssues}=await import('../build/data-issues.js');
  const t=read({headers:['exposure','n'],rows:[['Family member ','1'],['Family member','2'],['  Hospital room','3'],['Hospital room','4']]},
    {keys:['exposure'],valueField:'n'});
  assert.deepEqual([...new Set(t.rows.map(r=>r.key.exposure))],['Family member','Hospital room']);
  const trimmed=t.findings.filter(f=>f.kind==='trimmed-value');
  assert.equal(trimmed.length,1);
  assert.deepEqual(trimmed[0].rows,[1,3]);
  assert.equal(trimmed[0].text,'2 values in "exposure" had spaces around them, read without: "Family member " at row 1 is "Family member".');
  assert.match(summary(t),/1 column whose values were read without spaces around them/);
  const issues=tableIssues(t.findings,[],t.rows,()=>({total:0,missing:0,empty:0,mismatched:0}));
  assert.deepEqual(issues.filter(i=>i.kind==='ValueTrimmed').map(i=>[i.column,i.count,i.of]),[['exposure',2,4]]);
});

/** A LONG READ'S VALUE NAMED (2026-11-20): the column read is "total"; the table calls it "population". */
import {dataTable as readLong} from '../build/data-table.js';
test('a long read names its value as asked, and refuses a key\'s name',()=>{
  const file={headers:['district','total'],rows:[['A','10'],['B','20']]};
  const t=readLong(file,{keys:['district'],valueField:'total',valueAs:'population'});
  assert.equal(t.valueField,'population');assert.deepEqual(t.rows.map(r=>r.value),[10,20]);
  assert.equal(readLong(file,{keys:['district'],valueField:'total'}).valueField,'total');
  assert.throws(()=>readLong(file,{keys:['district'],valueField:'total',valueAs:'district'}),/is a key column/);
});

// A COUNT SAYS WHAT IT COUNTS (direction `tables-are-presented-wide`, 2026-11-23). A table melted from a wide file holds
// one row per subject per variable; the African Bat Database's 18,409 records were reported as 92,045 rows, on screen,
// in the write-up's prose and in the receipt. The practitioner: "And could be a dangerous interpretation."
test('a melted table counts the records its reader counts, and a long one counts rows',()=>{
  const file={headers:['district','men','women'],rows:[['North','3','4'],['South','5','6'],['East','7','8']]};
  const melted=declaredWide(wideDataTable(file,{keys:['district'],valueFields:['men','women'],
    measureKey:'measure',valueField:'population'}),{keys:['district'],measureKey:'measure'});
  assert.equal(melted.rowCount,6,'three districts by two variables');
  assert.deepEqual(recordsOf(melted),{count:3,noun:'record'});
  assert.equal(recordsSaid(melted),'3 records');
  // TWO IDENTICAL ROWS ARE TWO RECORDS: counting distinct subject keys collapsed 84 of the bat database's 18,409.
  const twice=declaredWide(wideDataTable({headers:['district','men','women'],rows:[['North','3','4'],['North','3','4']]},
    {keys:['district'],valueFields:['men','women'],measureKey:'measure',valueField:'population'}),
    {keys:['district'],measureKey:'measure'});
  assert.equal(recordsOf(twice).count,2,'the same district twice is two records, not one');
  // A file already long counts its rows: there is no melt, and the row count is what a reader counts.
  const long=dataTable({headers:['district','population'],rows:[['North','7'],['South','11']]},
    {keys:['district'],valueField:'population'});
  assert.deepEqual(recordsOf(long),{count:2,noun:'row'});
  assert.equal(recordsSaid(long),'2 rows');
});

/** THE SUMMARY COUNTS ROWS WHERE IT SAYS ROWS (2026-12-09). A Planner export read as a list, its 25 columns all keys,
 *  said "21930 rows with no key value" of 2,670 rows: one finding is written per empty key cell, and each was counted
 *  as a row. The target-outputs audit had met the same miscount, "184 rows with no key value" in a line list of 162. */
test('rows with an empty key column are counted as rows, not as empty cells',()=>{
  const missing=(row,column)=>({kind:'missing-key',rows:[row],column,text:''});
  const table={findings:[missing(1,'Notes'),missing(1,'Labels'),missing(2,'Notes'),missing(3,'Labels'),missing(3,'Goal')]};
  assert.equal(findingsSummary(table),'3 rows with an empty key column (5 empty cells)');
  assert.equal(findingsSummary({findings:[missing(4,'Notes')]}),'1 row with an empty key column');
});

/** A DECLARED PRIMARY KEY DECIDES WHICH EMPTY KEY CELLS ARE FINDINGS (2026-12-09). The practitioner, of the Planner
 *  export read as a list: *"Yes for Planner the Task number is the primary key."* Read as a list, every column is a key,
 *  and an empty Notes cell was a data quality finding. Where a primary key is declared, only it and any secondary keys
 *  must hold a value; with none declared, every key column still must. */
test('with a primary key declared, only the identifying columns must hold a value',()=>{
  const file={headers:['Task number','Name','Notes'],rows:[['1','Help desk',''],['2','Mission',''],['','Report','late']]};
  const all=wideDataTable(file,{keys:['Task number','Name','Notes'],valueFields:[],measureKey:'measure',valueField:''});
  assert.equal(all.findings.filter(f=>f.kind==='missing-key').length,3,'none declared: every key column counts');
  const keyed=wideDataTable(file,{keys:['Task number','Name','Notes'],valueFields:[],measureKey:'measure',valueField:'',primaryKey:['Task number']});
  const missing=keyed.findings.filter(f=>f.kind==='missing-key');
  assert.deepEqual(missing.map(f=>[f.rows[0],f.column]),[[3,'Task number']]);
  assert.equal(findingsSummary(keyed).split(', ')[0],'1 row with an empty key column');
  const long=dataTable({headers:['district','note','cases'],rows:[['North','','3'],['','x','4']]},
    {keys:['district','note'],valueField:'cases',primaryKey:['district']});
  assert.deepEqual(long.findings.filter(f=>f.kind==='missing-key').map(f=>f.column),['district']);
});
