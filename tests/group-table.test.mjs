import test from 'node:test';
import assert from 'node:assert/strict';

/** GROUPS IN THE ORDER OF THEIR NUMBERS (found 2026-11-15 on Salmonella's age groups, which read 18-35, 60-79, 36-59,
 *  1-4): where every value of a column starts with a number; any other column keeps the order its values first came in. */
test('age groups are listed in age order, and words in the order they first appeared',async()=>{
  const {groupTable}=await import('../build/group-table.js');
  const t=(values)=>({kind:'data-table',keys:['g'],valueField:'n',rowCount:values.length,missingValueCount:0,rows:values.map(g=>({key:{g},value:1}))});
  assert.deepEqual(groupTable(t(['18-35','60-79','36-59','1-4','18-35']),{by:['g'],aggregate:'count'}).table.rows.map(r=>r.key.g),['1-4','18-35','36-59','60-79']);
  assert.deepEqual(groupTable(t(['north','south','east','north']),{by:['g'],aggregate:'count'}).table.rows.map(r=>r.key.g),['north','south','east']);
});

/** COPILOT'S REVIEW OF PR #16: grouped by a word and a number, the words keep the order they came in and the numbers are
 *  ordered within each. by=['region','age']: north/18-35 then south/1-4 must not put south first. */
test('a word grouping keeps its order, and numbered groups are ordered within it',async()=>{
  const {groupTable}=await import('../build/group-table.js');
  const rows=[['north','18-35'],['south','1-4'],['north','1-4'],['south','18-35']].map(([region,age],i)=>({key:{region,age,id:`r${i}`},value:1}));
  const t={kind:'data-table',keys:['region','age','id'],valueField:'n',rowCount:rows.length,missingValueCount:0,rows};
  assert.deepEqual(groupTable(t,{by:['region','age'],aggregate:'count'}).table.rows.map(r=>`${r.key.region}/${r.key.age}`),
    ['north/1-4','north/18-35','south/1-4','south/18-35']);
});

/** EACH ROW WITH ITS GROUP'S VALUE BESIDE IT (the chart gallery's joinaggregate, experiment 244; the practitioner,
 *  2026-12-09: Total within groups gains it). Every row kept; a column named for the aggregate added. */
test('every row kept, with its group\'s mean beside it',async()=>{
  const {groupTable,besideName}=await import('../build/group-table.js');
  const rows=[['north','A',12],['north','B',30],['south','E',7],['south','F',null]].map(([region,district,value])=>({key:{region,district},value}));
  const t={kind:'data-table',keys:['region','district'],valueField:'cases',unit:'cases',rowCount:4,missingValueCount:1,rows};
  const r=groupTable(t,{by:['region'],aggregate:'mean',beside:true,excludeMissing:true});
  const name=besideName('mean','cases',['region']);
  assert.equal(name,'mean of cases within region');
  assert.deepEqual(r.table.keys,['region','district',name]);
  assert.deepEqual(r.table.rows.map(x=>[x.key.district,x.key[name],x.value]),[['A','21',12],['B','21',30],['E','7',7],['F','7',null]]);
  assert.equal(r.table.numericKeys[name],'cases');
  assert.equal(r.table.valueField,'cases');
  // Without excluding the empty cell, south's mean is unknown, and its rows say so with an empty cell.
  const strict=groupTable(t,{by:['region'],aggregate:'mean',beside:true});
  assert.deepEqual(strict.table.rows.map(x=>x.key[name]),['21','21','','']);
});

/** NO COLUMN GROUPED BY: one group, the whole table, as the gallery's difference from the mean takes it. */
test('beside each row with no column chosen, the whole table\'s value',async()=>{
  const {groupTable,besideName}=await import('../build/group-table.js');
  const rows=[['A',10],['B',20],['C',60]].map(([district,value])=>({key:{district},value}));
  const t={kind:'data-table',keys:['district'],valueField:'cases',rowCount:3,missingValueCount:0,rows};
  const name=besideName('mean','cases',[]);
  assert.equal(name,'mean of cases over all rows');
  assert.deepEqual(groupTable(t,{by:[],aggregate:'mean',beside:true}).table.rows.map(x=>x.key[name]),['30','30','30']);
});
