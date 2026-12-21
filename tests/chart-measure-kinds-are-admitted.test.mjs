import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chartSpecificationFacts} from '../build/chart-vega.js';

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
