import test from 'node:test';
import assert from 'node:assert/strict';
import {selectRows,selectRange} from '../build/select-rows.js';

/** SELECT ROWS BY A COLUMN OF A WIDE FILE (group C, decided 2026-11-29). "Counties whose total is 1,000 or more" could
 *  not be asked: a melted table's columns are values of its key, not columns, so only "measure" could be chosen, which
 *  keeps columns, not counties. A column of the file now selects whole records: every column of each county it keeps. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const counties={kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Alpha',{total:800,male:390}),...melted('Beta',{total:1200,male:590}),...melted('Gamma',{total:2000,male:990})],
  wide:{measureKey:'measure',subjectKeys:['county']}};
counties.rowCount=counties.rows.length;
const kept=r=>[...new Set(r.table.rows.map(x=>x.key.county))];

test('a range on a column of a wide file keeps whole records',()=>{
  const r=selectRange(counties,'total','1000','');
  assert.deepEqual(kept(r),['Beta','Gamma']);
  assert.equal(r.table.rows.length,4,'both columns of each county kept');
  assert.ok(r.table.wide,'still read wide');
  assert.deepEqual([r.kept,r.dropped],[2,1],'counted in records, not melted rows');
});
test('values ticked of a column of a wide file keep whole records',()=>{
  assert.deepEqual(kept(selectRows(counties,'total',['800'])),['Alpha']);
  assert.deepEqual(kept(selectRows(counties,'total',['800'],true)),['Beta','Gamma']);
});
test('a column the file does not have is refused naming the file\'s columns',()=>{
  assert.throws(()=>selectRange(counties,'elderly','1',''),/no "elderly" column\. Its columns are county, total, male/);
});
