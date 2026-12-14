import test from 'node:test';
import assert from 'node:assert/strict';
import {tableChart} from '../build/chart-output.js';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A CATEGORY'S NAME IS SHOWN WHOLE (the label review, 2026-12-14): Snow's water companies read "Lambeth Company and S…",
 *  cut at Vega-Lite's default of 180 pixels, a limit nobody chose. */
test('a bar chart\'s category axis shows each name whole, either way round',()=>{
  const name='Lambeth Company and Southwark and Vauxhall Company';
  const table={kind:'data-table',keys:['supply'],valueField:'deaths',rowCount:2,missingValueCount:0,
    rows:[{key:{supply:name},value:14},{key:{supply:'Southwark and Vauxhall Company'},value:1263}]};
  for(const orientation of ['horizontal','vertical']){
    const spec=chartVegaSpec(tableChart(table,'supply'),{renderer:'vega-lite',orientation});
    const layers=spec.layer??[spec];
    const axis=layers.map(l=>l.encoding?.[orientation==='horizontal'?'y':'x']?.axis).find(a=>a&&'labelOverlap' in a);
    assert.ok(axis,`a category axis, ${orientation}`);
    assert.equal(axis.labelLimit,0,orientation);
  }
});
