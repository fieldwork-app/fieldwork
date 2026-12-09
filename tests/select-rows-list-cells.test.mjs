import test from 'node:test';
import assert from 'node:assert/strict';
import {selectRows} from '../build/select-rows.js';

/** A CELL THAT LISTS SEVERAL VALUES (2026-12-08). A task assigned to two people is one row whose "assigned" cell holds
 *  both names with a separator between them, as a planner export writes it. Given the separator, Select rows reads
 *  each name in a cell on its own: keeping a person keeps every row that names them, alone or with others. Without
 *  one, a cell is one value, as before. Made-up names. */
const tasks=()=>{
  const rows=[['1','Ana'],['2','Ana, Ben'],['3','Ben'],['4',''],['5','Cy,Ana']]
    .map(([id,assigned])=>({key:{id,assigned},value:null}));
  return {kind:'data-table',keys:['id','assigned'],valueField:'value',rows,rowCount:rows.length,missingValueCount:rows.length};
};
const ids=result=>result.table.rows.map(r=>r.key.id);

test('keeping one value keeps every row whose cell lists it, in the table order',()=>{
  const result=selectRows(tasks(),'assigned',['Ana'],false,',');
  assert.deepEqual(ids(result),['1','2','5']);
  assert.equal(result.kept,3);assert.equal(result.dropped,2);
  assert.deepEqual(result.absent,[]);
});

test('leaving a value out drops every row whose cell lists it',()=>{
  assert.deepEqual(ids(selectRows(tasks(),'assigned',['Ana'],true,',')),['3','4']);
});

test('a value no cell lists is reported; without a separator a cell is one value',()=>{
  assert.deepEqual(selectRows(tasks(),'assigned',['Ana','Dee'],false,',').absent,['Dee']);
  assert.deepEqual(ids(selectRows(tasks(),'assigned',['Ana'])),['1']);
  assert.throws(()=>selectRows(tasks(),'assigned',['Cy']),/None of "Cy" is a value/);
});
