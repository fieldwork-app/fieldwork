/** A NUMBER WRITTEN WITH ITS UNIT, "4 hours" (2026-12-08, the Planner workbook's Effort and Duration).
 *
 *  A team planner writes effort as "4 hours" and "1 hour", and duration as "2 days", "3 hours" or "30 minutes". Read as
 *  text, a total of effort was refused. The unit is proposed from the cells and confirmed by a person; then the number is
 *  read where the cell's unit is the declared one, and a value in another unit is named and never converted. The tables
 *  here are made up, shaped as the export is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {unitNumber,unitInCells,declaredUnits,findingsSummary} from '../build/data-table.js';
import {unitProposals} from '../build/column-metadata.js';
import {groupTable} from '../build/group-table.js';

const table=(keys,rows,extra={})=>({kind:'data-table',keys,valueField:'',
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]])),value:null})),rowCount:rows.length,missingValueCount:rows.length,...extra});
const TASKS=table(['Task','Bucket','Effort','Duration'],[
  ['1','Kenya','4 hours','1 day'],['2','Kenya','1 hour','3 hours'],['3','Uganda','2 hours','2 days'],['4','Uganda','','30 minutes']]);

test('a cell is read as a number where its unit is the one declared, singular or plural',()=>{
  assert.deepEqual(unitNumber('4 hours','hours'),{value:4});
  assert.deepEqual(unitNumber('1 hour','hours'),{value:1});
  assert.deepEqual(unitNumber('2.5 Hours','hours'),{value:2.5});
  assert.deepEqual(unitNumber('7','hours'),{value:7});
  assert.deepEqual(unitNumber('','hours'),{value:null});
});

test('a cell in another unit is not read, and says its unit; nothing is converted',()=>{
  assert.deepEqual(unitNumber('3 hours','days'),{value:null,unit:'hours'});
  assert.deepEqual(unitNumber('about four','hours'),{value:null});
});

test('the unit is found in the cells: the commonest, written as the file writes it most',()=>{
  assert.deepEqual(unitInCells(['4 hours','1 hour','2 hours','']),{unit:'hours',read:3,others:{}});
  assert.deepEqual(unitInCells(['1 day','3 hours','2 days','30 minutes','1 day']),{unit:'day',read:3,others:{hours:1,minutes:1}});
  assert.equal(unitInCells(['Kenya','Uganda']),undefined);
  assert.equal(unitInCells(['4','5']),undefined);
});

test('the unit is proposed for each column that writes one, unconfirmed, from the file',()=>{
  const proposed=unitProposals(TASKS,['Task','Bucket','Effort','Duration'],'planner.xlsx');
  assert.deepEqual(proposed,{Effort:{unit:'hours',origin:'file',confirmed:false,from:'planner.xlsx'},
    Duration:{unit:'day',origin:'file',confirmed:false,from:'planner.xlsx'}});
});

test('a confirmed unit makes the column numeric; an unconfirmed one does not',()=>{
  const confirmed={Effort:{unit:'hours',origin:'practitioner',confirmed:true}};
  assert.deepEqual(declaredUnits(TASKS,confirmed).table.numericKeys,{Effort:'hours'});
  const proposed={Effort:{unit:'hours',origin:'file',confirmed:false}};
  assert.equal(declaredUnits(TASKS,proposed).table.numericKeys,undefined);
});

test('values in another unit are a finding that names the unit and the rows, and are left as written',()=>{
  const {table:out,findings}=declaredUnits(TASKS,{Duration:{unit:'days',origin:'practitioner',confirmed:true}});
  assert.equal(out.rows[1].key.Duration,'3 hours');
  assert.deepEqual(findings.map(f=>[f.kind,f.column,f.rows,f.unit]),
    [['unreadable-value','Duration',[2],'hours'],['unreadable-value','Duration',[4],'minutes']]);
  assert.equal(findings[0].text,'"3 hours" in Duration is in hours, not days: not read, and not converted.');
  assert.equal(findingsSummary({findings}),'2 values in another unit than their column\u2019s');
});

test('a total of a column declared in hours reads "4 hours" as 4',()=>{
  const {table:hours}=declaredUnits(TASKS,{Effort:{unit:'hours',origin:'practitioner',confirmed:true}});
  const totals=groupTable(hours,{by:['Bucket'],total:'Effort',aggregate:'sum'});
  const by=Object.fromEntries(totals.table.rows.map(r=>[r.key.Bucket,r.value]));
  assert.equal(by.Kenya,5);
});

test('a value in another unit leaves its group\'s total unknown, and the total says why',()=>{
  const {table:days}=declaredUnits(TASKS,{Duration:{unit:'days',origin:'practitioner',confirmed:true}});
  const totals=groupTable(days,{by:['Bucket'],total:'Duration',aggregate:'sum'});
  const by=Object.fromEntries(totals.table.rows.map(r=>[r.key.Bucket,r.value]));
  assert.equal(by.Kenya,null);
  assert.deepEqual(totals.otherUnits,{column:'Duration',unit:'days',values:{hours:1,minutes:1}});
});

test('a short unit ending in s is its own unit: ms is not m (Gemini, PR #38, 2026-12-08)',async()=>{
  const {unitNumber}=await import('../build/data-table.js');
  assert.deepEqual(unitNumber('5 ms','m'),{value:null,unit:'ms'});
  assert.deepEqual(unitNumber('5 m','ms'),{value:null,unit:'m'});
  assert.deepEqual(unitNumber('5 ms','ms'),{value:5});
  assert.deepEqual(unitNumber('4 hours','hour'),{value:4});
  assert.deepEqual(unitNumber('2 days','days'),{value:2});
});
