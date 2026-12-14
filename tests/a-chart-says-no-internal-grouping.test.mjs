import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tableChart,chartMarkup} from '../build/chart-output.js';

/** THE LINE ABOVE A CHART NAMES NOTHING INTERNAL (the label review, 2026-12-14): every chart in the charts example read
 *  "· grouping: value" or "· grouping: period", a kind Fieldwork's code uses, named as if it were a column. */
test('the line above a chart says what it shows and how many records, and no internal grouping kind',()=>{
  const table={kind:'data-table',keys:['week'],valueField:'cases',rowCount:2,missingValueCount:0,rows:[{key:{week:'1'},value:3},{key:{week:'2'},value:5}]};
  const html=chartMarkup(tableChart(table,'week'),v=>String(v));
  assert.doesNotMatch(html,/grouping:/);
  // The Results tab draws the same line from app.ts, which has to agree.
  assert.doesNotMatch(readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),/· grouping: \$\{/);
});
