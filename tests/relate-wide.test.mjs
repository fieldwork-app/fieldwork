import test from 'node:test';
import assert from 'node:assert/strict';
import {relateTable} from '../build/relate-table.js';

/** RELATE BRINGS ONE COLUMN OF A WIDE SECOND TABLE (group C, decided 2026-11-29). A melted second table holds each
 *  county once per column, so matching on county found three rows each and stopped, and the only thing to bring was
 *  "value", an unnamed mix of total, male and female. A column of the file is now brought by its name. */
const cases={kind:'data-table',keys:['county'],valueField:'cases',missingValueCount:0,rowCount:2,
  rows:[{key:{county:'Alpha'},value:7},{key:{county:'Beta'},value:9}]};
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const census={kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Alpha',{total:100,male:48,female:52}),...melted('Beta',{total:200,male:99,female:101})],
  wide:{measureKey:'measure',subjectKeys:['county']}};
census.rowCount=census.rows.length;

test('a column of a wide second table is brought by its name, once per row',()=>{
  const {table}=relateTable(cases,census,{on:'county',bring:'total'});
  assert.ok(table.keys.includes('total'),`brought as "total": ${table.keys.join(', ')}`);
  const alpha=table.rows.find(r=>r.key.county==='Alpha');
  assert.equal(String(alpha.key.total),'100');
  assert.equal(table.rows.length,2,'one row per case row, not three');
});
test('a column the wide file does not have is refused, naming the ones it has',()=>{
  assert.throws(()=>relateTable(cases,census,{on:'county',bring:'elderly'}),/no "elderly" column\. Its columns are county, total, male, female/);
});

/** AND ALSO BRING TAKES A WIDE FILE'S COLUMNS OF NUMBERS (table-4, 0.228 item 6): male and female beside the total,
 *  each a number in the table's unit. They were refused as columns the second table does not have. */
test('more columns of a wide second table come across beside the one brought, as numbers',()=>{
  const {table}=relateTable(cases,{...census,unit:'people'},{on:'county',bring:'total',alsoBring:['male','female']});
  for(const c of ['total','male','female'])assert.ok(table.keys.includes(c),`"${c}" brought: ${table.keys.join(', ')}`);
  const beta=table.rows.find(r=>r.key.county==='Beta');
  assert.deepEqual([beta.key.total,beta.key.male,beta.key.female].map(String),['200','99','101']);
  assert.equal(table.rows.length,2);
  assert.equal(table.numericKeys?.male,'people');
  assert.equal(table.numericKeys?.female,'people');
});
test('a wide column brought beside a key column of the second table',()=>{
  const named={...census,keys:['county','region','measure'],rows:census.rows.map(r=>({...r,key:{...r.key,region:r.key.county==='Alpha'?'North':'South'}}))};
  const {table}=relateTable(cases,named,{on:'county',bring:'region',alsoBring:['female']});
  const alpha=table.rows.find(r=>r.key.county==='Alpha');
  assert.deepEqual([alpha.key.region,String(alpha.key.female)],['North','52']);
  assert.equal(table.rows.length,2);
});
test('a wide column the file does not have is refused from And also bring, naming the ones it has',()=>{
  assert.throws(()=>relateTable(cases,census,{on:'county',bring:'total',alsoBring:['elderly']}),/no "elderly" column\. Its columns are county, total, male, female/);
});
