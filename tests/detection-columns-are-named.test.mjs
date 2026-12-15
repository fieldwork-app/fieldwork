import test from 'node:test';
import assert from 'node:assert/strict';
import {detectTable,detectSettings} from '../build/aberration.js';
import {wideCells} from '../build/data-table-ui.js';

/** DETECTION'S COLUMNS, NAMED FOR WHAT THEY HOLD (0.231 item 8; decided 2026-12-14: "wide, named by method"). The table
 *  read as one row per period, the input's own time column first, then observed, expected, threshold, the method's
 *  statistic and limit by name, and whether the period signals. No column read "statistic", "limit", "measure" or
 *  "value" with nothing to say whose. */
const days=Array.from({length:12},(_,i)=>`2026-01-${String(i+1).padStart(2,'0')}`);
const table={kind:'data-table',keys:['period'],valueField:'cases',rowCount:12,missingValueCount:0,
  rows:days.map((d,i)=>({key:{period:d},value:[3,4,3,5,4,3,4,12,4,3,4,5][i]}))};

test('Detection reads as one row per period, its columns named for the method',()=>{
  const found=detectTable(table,{...detectSettings({method:'ears-c2'}),timeField:'period'});
  assert.ok(found.table.shownWide,'shown wide: one row per period');
  const frame=wideCells(found.table);
  assert.deepEqual(frame.columns,['period','observed','expected','threshold','C2 statistic','C2 limit','signals']);
  assert.equal(frame.rows.length,12);
  for(const name of ['statistic','limit','signal','value'])assert.ok(!frame.columns.includes(name),name);
});

test('each method names its own statistic and limit',()=>{
  const names=m=>wideCells(detectTable(table,{...detectSettings({method:m}),timeField:'period'}).table).columns.slice(4,6);
  assert.deepEqual(names('cusum'),['CUSUM statistic','CUSUM limit']);
  assert.deepEqual(names('ewma'),['EWMA statistic','EWMA limit']);
});

test('a chart saved before the names were given reads them by their names now',async()=>{
  const {validateWorkflow}=await import('../build/core.js');
  const w=validateWorkflow({schema:'fieldwork/workflow/1',name:'Saved',nodes:[
    {id:'d',type:'detect_unusual_counts',x:0,y:0,params:{label:'CUSUM',timeField:'period',method:'cusum',baselinePeriods:28}},
    {id:'c',type:'chart_output',x:300,y:0,params:{label:'Chart',figure:'series',panelsBy:'measure',seriesMarks:{statistic:'line',limit:'dashed'},
      signals:{from:'signal',on:'statistic',label:'signal'}}}],edges:[{id:'e',from:'d',to:'c',port:'records'}]});
  const p=w.nodes.find(n=>n.id==='c').params;
  assert.deepEqual(p.seriesMarks,{'CUSUM statistic':'line','CUSUM limit':'dashed'});
  assert.deepEqual(p.signals,{from:'signals',on:'CUSUM statistic',label:'signal'});
});
