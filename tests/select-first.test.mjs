/** THE FIRST n BY A VALUE (the chart gallery's top-k and argmax, experiment 244; the practitioner, 2026-12-09: Select
 *  rows gains it, within each group if chosen). Made-up cases by region and district. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {selectFirst,firstSentence} from '../build/select-rows.js';

const table=()=>{
  const rows=[['north','A',12],['north','B',30],['north','C',30],['north','D',null],['south','E',7],['south','F',22],
    ['south','G',5]].map(([region,district,value])=>({key:{region,district},value}));
  return {kind:'data-table',keys:['region','district'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:1};
};

test('the first three by the largest value, ties kept, a row with no value left out and counted',()=>{
  const r=selectFirst(table(),{n:3,by:'cases',order:'largest'});
  assert.deepEqual(r.table.rows.map(x=>x.key.district),['B','C','F']);
  assert.equal(r.kept,3);assert.equal(r.dropped,4);assert.equal(r.noValue,1);
  // A tie at the last place keeps every row tied there.
  assert.deepEqual(selectFirst(table(),{n:1,by:'cases',order:'largest'}).table.rows.map(x=>x.key.district),['B','C']);
});

test('the largest in each group, and the smallest',()=>{
  const r=selectFirst(table(),{n:1,by:'cases',order:'largest',within:['region']});
  assert.deepEqual(r.table.rows.map(x=>x.key.district),['B','C','F']);
  assert.deepEqual(selectFirst(table(),{n:1,by:'cases',order:'smallest',within:['region']}).table.rows.map(x=>x.key.district),['A','G']);
  assert.equal(firstSentence({n:1,by:'cases',order:'largest',within:['region']}),
    'Keeps the row with the largest cases in each region; rows tied for it are all kept.');
  assert.equal(firstSentence({n:5,by:'cases',order:'largest'}),
    'Keeps the 5 rows with the largest cases; rows tied for the last place are all kept.');
});

test('a key column holding numbers can rank; one holding words is refused, and n must be a whole number',()=>{
  const t=table();t.rows.forEach((r,i)=>{r.key.population=String(1000-i*10);});t.keys.push('population');
  assert.deepEqual(selectFirst(t,{n:2,by:'population',order:'smallest'}).table.rows.map(x=>x.key.district),['G','F']);
  assert.throws(()=>selectFirst(table(),{n:2,by:'district',order:'largest'}),/"district" holds values that are not numbers/);
  assert.throws(()=>selectFirst(table(),{n:0,by:'cases',order:'largest'}),/a whole number of rows, 1 or more/);
});
