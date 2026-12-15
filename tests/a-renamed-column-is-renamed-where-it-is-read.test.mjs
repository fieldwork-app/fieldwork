/** A COLUMN RENAMED IS RENAMED WHERE IT IS READ (PR #59's review, 2026-12-15). Two of 0.231's renames reached only the
 *  step wired straight after them: Detection's measures, and a count named for what a row is. And a count named for a
 *  row could take the name of one of the step's own keys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {seriesTable} from '../build/case-series.js';
import {groupTable} from '../build/group-table.js';
import {migrateDetectionMeasures} from '../build/aberration.js';

test('records said to be periods are not counted under the period column’s own name',()=>{
  const t=seriesTable({bins:[{key:'2024-01',count:3}],record:{one:'period',many:'period'},period:'month',undated:[],firstPeriod:'2024-01',lastPeriod:'2024-01'});
  assert.ok(!t.keys.includes(t.valueField),`the count is named ${t.valueField}, a key`);
});

test('a count of rows said to be districts, grouped by district, is not named district',()=>{
  const table={kind:'data-table',keys:['district','id'],valueField:'age',record:{one:'district',many:'district'},rowCount:2,missingValueCount:0,
    rows:[{key:{district:'A',id:'1'},value:3},{key:{district:'A',id:'2'},value:4}]};
  const made=groupTable(table,{by:['district'],aggregate:'count'}).table;
  assert.ok(!made.keys.includes(made.valueField),`the count is named ${made.valueField}, a key`);
});

const detection=(chartSignals,select)=>({nodes:[
  {id:'detect',type:'detect_unusual_counts',params:{label:'d',timeField:'week',method:'ears-c1'}},
  {id:'pick',type:'select_rows',params:{label:'p',...select}},
  {id:'chart',type:'chart_output',params:{label:'c',seriesMarks:{observed:'bar',limit:'line'},signals:chartSignals}}],
  edges:[{from:'detect',to:'pick'},{from:'pick',to:'chart'}]});

test('a chart after Select rows reads Detection’s measures by their names now',()=>{
  const w=detection({from:'signal',on:'observed'},{keyColumn:'measure',values:['observed','signal']});
  migrateDetectionMeasures(w);
  const chart=w.nodes.find(n=>n.id==='chart').params;
  assert.equal(chart.signals.from,'signals');
  assert.deepEqual(Object.keys(chart.seriesMarks),['observed','C1 limit']);
  assert.deepEqual(w.nodes.find(n=>n.id==='pick').params.values,['observed','signals']);
});

test('Select rows on another column keeps its values',()=>{
  const w=detection({from:'signal',on:'observed'},{keyColumn:'district',values:['limit','signal']});
  migrateDetectionMeasures(w);
  assert.deepEqual(w.nodes.find(n=>n.id==='pick').params.values,['limit','signal']);
});

// PR #59'S RE-REVIEW (2026-12-15): what one record is, said on Point data, was lost when its records became a table.
test('Point data’s records as a table keep what one record is, so a count of them is named for it',async()=>{
  const {pointsAsTable}=await import('../build/core.js');
  const t=pointsAsTable({type:'FeatureCollection',record:{one:'visit',many:'visits'},
    features:[{id:'1',geometry:{type:'Point',coordinates:[0,0]},properties:{ward:'A'}},{id:'2',geometry:{type:'Point',coordinates:[0,0]},properties:{ward:'A'}}]});
  assert.deepEqual(t.record,{one:'visit',many:'visits'});
  assert.equal(groupTable(t,{by:['ward'],aggregate:'count'}).table.valueField,'visits');
});
