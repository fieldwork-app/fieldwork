import test from 'node:test';
import assert from 'node:assert/strict';
import {relateTable,relateShape} from '../build/relate-table.js';

/** SEVERAL COLUMNS BROUGHT BY ONE RELATE (2026-12-08). A task list's countries related to a table of country names and
 *  codes brought iso3 in one step and iso2 in another; one step brings both, from the same matched row. Made up. */
const tableOf=(keys,rows,valueField='n')=>({kind:'data-table',keys,valueField,rowCount:rows.length,missingValueCount:0,
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,r[i]])),value:1}))});
const tasks=tableOf(['task','country'],[['1','Kenya'],['2','Uganda'],['3','Atlantis'],['4','Kenya']]);
const codes=tableOf(['name','iso3','iso2','region'],[['Kenya','KEN','KE','East'],['Uganda','UGA','UG','East'],['Peru','PER','PE','South']]);

test('the columns asked for come from the same matched row, each under its own name',()=>{
  const request={on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso2','region']};
  const r=relateTable(tasks,codes,{...request,unmatched:{decision:'drop',signature:relateShape(tasks,codes,request).signature}});
  assert.deepEqual(r.table.keys,['task','country','iso3','iso2','region']);
  assert.deepEqual(r.table.rows.map(x=>[x.key.task,x.key.iso3,x.key.iso2,x.key.region]),
    [['1','KEN','KE','East'],['2','UGA','UG','East'],['4','KEN','KE','East']]);
});

test('a row kept unmatched carries the label in the first column and nothing in the others',()=>{
  const request={on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso2']};
  const signature=relateShape(tasks,codes,request).signature;
  const r=relateTable(tasks,codes,{...request,unmatched:{decision:'keep',label:'not found',signature}});
  assert.deepEqual(r.table.rows.map(x=>[x.key.task,x.key.iso3,x.key.iso2]),
    [['1','KEN','KE'],['2','UGA','UG'],['3','not found',''],['4','KEN','KE']]);
});

test('a key whose rows disagree on another column stops the step, naming the column',()=>{
  const twice=tableOf(['name','iso3','iso2'],[['Kenya','KEN','KE'],['Kenya','KEN','KY'],['Uganda','UGA','UG']]);
  assert.throws(()=>relateTable(tasks,twice,{on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso2']}),
    /gives "Kenya" more than one "iso2": "KE" and "KY"/);
  // One row per match keeps both, each with its own pair.
  const request={on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso2'],several:'each'};
  const r=relateTable(tasks,twice,{...request,unmatched:{decision:'drop',signature:relateShape(tasks,twice,request).signature}});
  assert.deepEqual(r.table.rows.filter(x=>x.key.task==='1').map(x=>x.key.iso2),['KE','KY']);
});

test('a column the second table lacks, one being matched on, or one the first table has, is refused by name',()=>{
  assert.throws(()=>relateTable(tasks,codes,{on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso4']}),/no "iso4" column/);
  assert.throws(()=>relateTable(tasks,codes,{on:'country',rightOn:'name',bring:'iso3',alsoBring:['name']}),/"name" is a column being matched on/);
  const withIso2=tableOf(['task','country','iso2'],[['1','Kenya','x']]);
  assert.throws(()=>relateTable(withIso2,codes,{on:'country',rightOn:'name',bring:'iso3',alsoBring:['iso2']}),/already has a "iso2" column/);
});
