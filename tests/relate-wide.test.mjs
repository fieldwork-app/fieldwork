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
