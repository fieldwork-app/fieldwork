import test from 'node:test';
import assert from 'node:assert/strict';

/** THE TABLE WIDGETS AUDIT, 2026-12-08 (docs/audits/table-widgets-audit-2026-12-08.md): a wide file is held melted, one
 *  row per record per column under a key the melt made. That key names the file's columns and is not one of them; no
 *  picker offers it, and no step after a wide file reads it as a long table. */
const wide=(rows,columns=['cases','deaths'])=>{
  const melted=rows.flatMap(r=>columns.map(c=>({key:{region:r.region,district:r.district,measure:c},value:r[c]??null})));
  return {kind:'data-table',keys:['region','district','measure'],valueField:'value',rowCount:melted.length,missingValueCount:0,
    wide:{measureKey:'measure',subjectKeys:['region','district']},rows:melted};
};
const file=wide([{region:'north',district:'A',cases:10,deaths:1},{region:'north',district:'B',cases:20,deaths:3},
  {region:'south',district:'C',cases:5,deaths:0}]);

test('Total within groups offers the file\'s columns: no melt key to keep, each column of numbers to total',async()=>{
  const {groupPickers}=await import('../build/group-ui.js');
  const p=groupPickers(file.keys,file,file.valueField);
  assert.deepEqual(p.keep,['region','district']);
  assert.ok(!p.totals.includes('measure')&&!p.totals.includes('value'));
  assert.ok(p.totals.includes('cases')&&p.totals.includes('deaths'));
  assert.match(p.everyLabel,/cases, deaths/);
});

test('one column of a wide file, totalled within groups, is that column alone',async()=>{
  const {groupTable}=await import('../build/group-table.js');
  const r=groupTable(file,{by:['region'],aggregate:'sum',total:'deaths'});
  assert.deepEqual(r.table.rows.map(x=>[x.key.region,x.value]),[['north',4],['south',0]]);
  assert.ok(!r.table.keys.includes('measure'));
});

test('Relate a column does not offer a wide file\'s melt key to match on',async()=>{
  const {matchable}=await import('../build/relate-ui.js');
  assert.deepEqual(matchable(file.keys,file),['region','district']);
  assert.deepEqual(matchable(['region','x'],{keys:['region','x']}),['region','x']);
});

test('Rate says a wide file has both numbers on each row, not one row per measure',async()=>{
  const {rateSentence}=await import('../build/series-rate-ui.js');
  const p={numeratorField:'cases',denominatorField:'population',denominatorUnit:'people',multiplier:1000,rateKind:'rate',
    source:'table',tableForm:'long',measureKey:'measure'};
  assert.match(rateSentence(p,true),/both numbers on each row/);
  assert.doesNotMatch(rateSentence(p,true),/one row per measure/);
});

test('Append rows: two wide files stack as a wide table, a column renamed, a new key per record',async()=>{
  const {appendTables,fileColumnsOf,columnGrid}=await import('../build/append-rows.js');
  const second=wide([{region:'east',district:'D',n_cases:7,deaths:2}],['n_cases','deaths']);
  assert.deepEqual(fileColumnsOf(second),['region','district','n_cases','deaths']);
  assert.ok(!columnGrid([file,second]).some(row=>row.as==='measure'));
  const r=appendTables([file,second],{stackUnder:[{table:1,column:'n_cases',as:'cases'}],newKey:'row'},['first','second']);
  assert.equal(r.table.wide?.measureKey,'measure');
  const cases=r.table.rows.filter(x=>x.key.measure==='cases');
  assert.equal(cases.length,4);
  assert.ok(!r.table.rows.some(x=>x.key.measure==='n_cases'));
  // ONE NUMBER PER RECORD: a record's cases and deaths share it.
  const rowKey='row';
  const d=r.table.rows.filter(x=>x.key.district==='D');
  assert.equal(new Set(d.map(x=>x.key[rowKey])).size,1);
  assert.equal(new Set(r.table.rows.map(x=>x.key[rowKey])).size,4);
});
