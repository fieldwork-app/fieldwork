/** ONE ROW PER VALUE OF A LISTED CELL (experiment 246, 2026-12-08).
 *
 *  A task assigned to two people was one row whose cell named both, so a count by person counted "Ana, Ben" as a person
 *  of its own. The tables here are made up: a task list read long, the same read wide with hours, and a list of works
 *  whose authors are separated by semicolons because a comma sits inside each name. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {oneRowPerValue} from '../build/one-row-per-value.js';
import {wideDataTable,declaredWide,wideRecords} from '../build/data-table.js';
import {groupTable} from '../build/group-table.js';

const table=(keys,rows,extra={})=>({kind:'data-table',keys,valueField:'value',
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]])),value:null})),rowCount:rows.length,missingValueCount:rows.length,...extra});
const TASKS=table(['Task','Assigned to'],[['1','Ana, Ben'],['2','Ben'],['3',''],['4','Ana, Cy, Ana']],{primaryKey:['Task']});

test('each value a cell lists is a row of its own, holding that value',()=>{
  const {table:out}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.deepEqual(out.rows.map(r=>[r.key.Task,r.key['Assigned to']]),
    [['1','Ana'],['1','Ben'],['2','Ben'],['3',''],['4','Ana'],['4','Cy']]);
  assert.equal(out.rowCount,6);
});

test('each copy carries its share of the row, so the shares total the rows that came in',()=>{
  const {table:out,shareColumn}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.equal(shareColumn,'share');
  assert.deepEqual(out.rows.map(r=>r.key.share),['0.5','0.5','1','1','0.5','0.5']);
  assert.equal(out.rows.reduce((n,r)=>n+Number(r.key.share),0),4);
  // Totalled by person, the shares give each person's part of the work: Ana half of task 1 and half of task 4.
  const shared=groupTable(out,{by:['Assigned to'],total:'share',aggregate:'sum'}).table;
  assert.equal(shared.rows.find(r=>r.key['Assigned to']==='Ana').value,1);
});

test('a count by person counts every task a person is on, alone or with others',()=>{
  const {table:out}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  const counted=groupTable(out,{by:['Assigned to'],aggregate:'count'}).table;
  const by=Object.fromEntries(counted.rows.map(r=>[r.key['Assigned to'],r.value]));
  assert.equal(by.Ana,2);assert.equal(by.Ben,2);assert.equal(by.Cy,1);
});

test('what was done is counted: rows in and out, cells listing several, values named twice, empty cells',()=>{
  const r=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.deepEqual({rowsIn:r.rowsIn,rowsOut:r.rowsOut,listed:r.listed,repeated:r.repeated,empty:r.empty},
    {rowsIn:4,rowsOut:6,listed:2,repeated:1,empty:1});
  assert.match(r.sentence,/4 rows became 6/);
});

test('the declared key gains the split column, since the task alone no longer names a row',()=>{
  const {table:out}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.deepEqual(out.primaryKey,['Task','Assigned to']);
  assert.ok(out.keys.includes('share'));
});

test('the separator is the one declared: a comma inside a name stays in the name',()=>{
  const works=table(['Work','Authors'],[['W1','Smith, J; Lee, K'],['W2','Osei, A']]);
  const {table:out}=oneRowPerValue(works,{column:'Authors',separator:';'});
  assert.deepEqual(out.rows.map(r=>r.key.Authors),['Smith, J','Lee, K','Osei, A']);
});

test('a table read wide keeps each record whole, copied once per value',()=>{
  const wide=declaredWide(wideDataTable({headers:['Task','Assigned to','Hours','Days'],rows:[['1','Ana, Ben','4','1'],['2','Cy','2','1']]},
    {keys:['Task','Assigned to'],valueFields:['Hours','Days'],measureKey:'measure',valueField:'value'}),{keys:['Task','Assigned to'],measureKey:'measure'});
  const {table:out}=oneRowPerValue(wide,{column:'Assigned to',separator:','});
  const records=wideRecords(out).records;
  assert.deepEqual(records.map(r=>[r.key.Task,r.key['Assigned to'],r.key.share,r.values.Hours,r.values.Days]),
    [['1','Ana','0.5',4,1],['1','Ben','0.5',4,1],['2','Cy','1',2,1]]);
  assert.ok(out.wide.subjectKeys.includes('share'));
});

test('a share column already in the table is not overwritten',()=>{
  const t=table(['Task','Assigned to','share'],[['1','Ana, Ben','x']]);
  const r=oneRowPerValue(t,{column:'Assigned to',separator:','});
  assert.equal(r.shareColumn,'share 2');
  assert.deepEqual(r.table.rows.map(x=>[x.key.share,x.key['share 2']]),[['x','0.5'],['x','0.5']]);
});

test('no column, a column the table lacks, or no separator is refused by name',()=>{
  assert.throws(()=>oneRowPerValue(TASKS,{column:'',separator:','}),/Choose the column/);
  assert.throws(()=>oneRowPerValue(TASKS,{column:'Owner',separator:','}),/no "Owner" column.*Task, Assigned to/);
  assert.throws(()=>oneRowPerValue(TASKS,{column:'Assigned to',separator:''}),/separator/);
});

test('a table of one record a row stays one record a row, and the view does not spread the values into columns',async()=>{
  const {wideFrame}=await import('../build/data-table-ui.js');
  assert.equal(wideFrame(TASKS),null);
  const {table:out}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.deepEqual(out.record,{one:'row for one value of Assigned to',many:'rows, one for each value of Assigned to'});
  assert.equal(wideFrame(out),null);
});

// THE SHARE IS A NUMBER, DECLARED SO (`ds-4`'s live half, 2026-12-23). Since 0.234 a key column holds numbers in SQL only
// if the table declares it (`numericKeys`), and this step wrote the share without saying so: queried for the tasks
// worked alone, `share > 0.5` compared text with a number and answered nothing, and `AVG(share)` read text.
test('the share column is declared a number, so a query reads it as one',async()=>{
  const {createRequire}=await import('node:module');
  const SQL=await createRequire(import.meta.url)('sql.js')();
  const {queryTables}=await import('../build/query-tables.js');
  const {sqlRowsOf}=await import('../build/sql-equivalent.js');
  const {table:out}=oneRowPerValue(TASKS,{column:'Assigned to',separator:','});
  assert.ok(out.numericKeys&&'share' in out.numericKeys,'the share column is not declared a number');
  assert.ok(sqlRowsOf(out).numbers.includes('share'));
  const alone=queryTables(SQL,[{table:out,name:'Tasks'}],{label:'Q',query:'SELECT "Task" FROM "Tasks" WHERE share > 0.5 ORDER BY "Task"'});
  assert.deepEqual(alone.table.rows.map(r=>r.key.Task),['2','3'],'the tasks done by one person alone');
  // A share computed for a table that already declared numbers keeps them declared.
  const {table:hours}=oneRowPerValue({...TASKS,numericKeys:{Task:''}},{column:'Assigned to',separator:','});
  assert.deepEqual(Object.keys(hours.numericKeys).sort(),['Task','share']);
});
