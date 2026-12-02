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
