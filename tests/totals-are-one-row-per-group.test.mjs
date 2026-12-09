/** A TOTAL HAS ONE ROW PER GROUP, AND SAYS SO (2026-12-08). Found on a team planner's tasks counted by bucket, related to
 *  the countries table for each bucket's ISO code, allowing for spelling: Table spread the count across columns headed
 *  "matched exactly", "matched allowing for spelling (0.99)" and "decided". Every column of that table describes its
 *  bucket, so nothing was a variable to spread; a fallback for a melted column took the last one. Total within groups
 *  makes one row per group by construction, and now declares its group columns the key of its rows, so every step after
 *  it that keeps its rows (Relate does) is read as one row per record. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {groupTable} from '../build/group-table.js';
import {relateTable} from '../build/relate-table.js';
import {wideFrame} from '../build/data-table-ui.js';

const table=(keys,rows,extra={})=>({kind:'data-table',keys,valueField:'value',
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]])),value:null})),rowCount:rows.length,missingValueCount:rows.length,...extra});
const TASKS=table(['Task','Bucket'],[['1','Uganda'],['2','Uganda'],['3','Domincan Republic'],['4','Kenya'],['5','Kenya'],['6','Kenya']],{primaryKey:['Task']});
const COUNTRIES=table(['name','iso3'],[['Uganda','UGA'],['Dominican Republic','DOM'],['Kenya','KEN']]);

test('a count by one column declares that column the key of its rows',()=>{
  const counted=groupTable(TASKS,{by:['Bucket'],aggregate:'count'}).table;
  assert.deepEqual(counted.primaryKey,['Bucket']);
  assert.equal(counted.secondaryKeys,undefined);
});

test('related allowing for spelling, the counts are one row per bucket, not spread by how each name matched',()=>{
  const counted=groupTable(TASKS,{by:['Bucket'],aggregate:'count'}).table;
  const related=relateTable(counted,COUNTRIES,{on:'Bucket',rightOn:'name',bring:'iso3',spelling:{dropWords:[],threshold:0.88,decisions:{}}}).table;
  assert.equal(related.keys.length,3,'Bucket, iso3 and how the name matched');
  assert.equal(wideFrame(related),null);
});

// NOT FOR SEVERAL COLUMNS: Chart reads a declared key with a column of two values as a paired design (before and after),
// and a total by age band and sex is not one (tests/chart-preview.browser.mjs failed when both were declared).
test('a sum by two columns declares no key, drops the input\'s, and is still a cross-tab',()=>{
  const keys=['District','Year','Clinic'];
  const rows=[['A','2024','x',1],['A','2024','y',1],['A','2025','x',2],['B','2024','x',3],['B','2025','x',4]];
  const input={kind:'data-table',keys,valueField:'cases',rows:rows.map(r=>({key:{District:r[0],Year:r[1],Clinic:r[2]},value:r[3]})),
    rowCount:rows.length,missingValueCount:0,primaryKey:['Clinic']};
  const summed=groupTable(input,{by:['District','Year'],aggregate:'sum'}).table;
  assert.equal(summed.primaryKey,undefined);
  assert.ok(wideFrame(summed),'two keys still read across');
});
