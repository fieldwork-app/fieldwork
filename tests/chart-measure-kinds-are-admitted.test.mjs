import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Parser, Store} from 'n3';
import {chartSpecificationFacts} from '../build/chart-vega.js';
import {validateGraph, summarize} from '../scripts/validate-ontology.mjs';

/** EVERY MEASURE KIND A CHART WRITES IS ONE ITS RECEIPT SHAPE ADMITS (2026-12-20). A chart that differences its bands
 *  writes `band-difference-of-<kind>`, and the shape's sh:in listed only the four kinds, so every banded receipt failed
 *  its own shape. Read from the shape file, so a kind added on one side alone fails here. */
const shapes=readFileSync(new URL('../ontology/shapes/runtime-receipts.ttl',import.meta.url),'utf8');
const admitted=[...(/fw:chartMeasureKind;[^\]]*sh:in \(([^)]*)\)/.exec(shapes)?.[1]??'').matchAll(/"([^"]+)"/g)].map(m=>m[1]);
const chart={field:'count',caption:'Bands',total:250,bins:[{key:'a',label:'within 5 min',count:216,order:5},{key:'b',label:'within 1 min',count:48,order:1}]};
const written=(kind,bandMeasure)=>/fw:chartMeasureKind "([^"]+)"/.exec(chartSpecificationFacts(
  {id:'c',type:'chart_output',params:{label:'Bands',...(bandMeasure?{bandMeasure}:{})}},'r','s',chart,kind))?.[1];

test('each measure kind, banded or not, is admitted by the receipt shape',()=>{
  assert.ok(admitted.length>=4,`the shape lists its kinds: ${admitted}`);
  for(const kind of ['record-count','location-membership-count','numeric-total','value'])
    for(const banded of [undefined,'difference']){
      const said=written(kind,banded);
      assert.ok(admitted.includes(said),`${said} is written and the shape does not admit it`);
    }
});

/** THE RECEIPT IS VALIDATED, NOT READ (2026-12-21). The test above reads one property's `sh:in` out of the shape file
 *  with a regular expression, so it saw the measure kind admitted and missed everything else the same receipt writes.
 *  The review of PR #65 found two: a banded chart's `fw:chartUnitStatus`, which the fix of 2026-12-20 did not admit,
 *  and the `line` mark, which `src/chart-vega.ts` has accepted and the shape has never admitted. */
const conformanceOf=async params=>summarize(await validateGraph(new Store(new Parser().parse(
  chartSpecificationFacts({id:'c',type:'chart_output',params:{label:'Bands',...params}},'r','s',chart,'record-count')))));

test('a chart receipt conforms to its own shape, banded or marked however the widget allows',async()=>{
  for(const params of [{},{bandMeasure:'difference'},{bandMeasure:'cumulative'},
    {mark:'bar'},{mark:'point'},{mark:'line'},{mark:'line',bandMeasure:'difference'}]){
    const report=await conformanceOf(params);
    assert.ok(report.conforms,`${JSON.stringify(params)} writes a receipt its shape refuses: `
      +report.results.map(r=>`${r.path} ${r.message.join(' ')}`).join('; '));
  }
});
