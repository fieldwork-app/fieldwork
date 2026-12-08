import test from 'node:test';
import assert from 'node:assert/strict';
import {tableChart} from '../build/chart-output.js';
import {chartVegaSpec} from '../build/chart-vega.js';
import {caseSeriesFromTable,seriesChart} from '../build/case-series.js';

/** THE AXES SAY WHAT IS THERE (2026-12-08, from the Planner report): a count of tasks by bucket read "Value" up its
 *  axis, and tasks by month of a Start column "Date of unstated kind, by month". A table's number is titled as the
 *  table names it, and a date of unstated kind by its column. Made-up rows. */
/** The first y encoding's title anywhere in the spec, layers included. */
const yTitle=spec=>{let found;JSON.stringify(spec,(k,v)=>{if(found===undefined&&k==='y'&&v&&typeof v==='object'&&'title' in v)found=v.title;return v;});return found;};

test('a bar chart of a table titles its number axis as the table names its number, never "Value"',()=>{
  const counted={kind:'data-table',keys:['bucket'],valueField:'rows',rows:[{key:{bucket:'North'},value:3},{key:{bucket:'South'},value:1}],
    rowCount:2,missingValueCount:0};
  const chart=tableChart(counted);
  assert.equal(chart.valueTitle,'rows');
  assert.equal(yTitle(chartVegaSpec(chart,{label:'Chart'})),'rows');
  const withUnit=tableChart({...counted,unit:'tasks'});
  assert.equal(yTitle(chartVegaSpec(withUnit,{label:'Chart'})),'tasks','a unit, where the table has one, still comes first');
});

test('a date of unstated kind is named by its column on the axis',()=>{
  const table={kind:'data-table',keys:['task','Start'],valueField:'value',rowCount:2,missingValueCount:2,
    rows:[{key:{task:'1',Start:'2025-08-20T09:00'},value:null},{key:{task:'2',Start:'2025-09-01'},value:null}]};
  const chart=seriesChart(caseSeriesFromTable(table,{dateField:'Start',dateKind:'other',period:'month',rowAsCase:true}));
  assert.equal(chart.categoryTitle,'Start, by month');
  const onset=seriesChart(caseSeriesFromTable(table,{dateField:'Start',dateKind:'onset',period:'month',rowAsCase:true}));
  assert.equal(onset.categoryTitle,'Date of onset, by month','a stated kind is still said by its kind');
});
